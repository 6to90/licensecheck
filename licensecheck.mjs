#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";

const VERSION = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")).version;
const LABEL = ["permissive", "weak copyleft", "STRONG COPYLEFT", "unknown"];
const UNKNOWN = 3;

const RULES = [
  [/^UNLICENSED$/i, UNKNOWN],
  [/^(?:A?GPL|SSPL|OSL|EUPL|CC-BY-NC)/i, 2],
  [/^(?:LGPL|MPL|EPL|CDDL|CC-BY-SA)/i, 1],
  [/^(?:MIT|ISC|BSD|APACHE|0BSD|UNLICENSE|CC0|BLUEOAK|PYTHON|ZLIB|WTFPL|CC-BY-[34]|PSF|OFL)(?:[-.+][\w.+-]*)?$/i, 0],
];

const clean = (v) => String(v).replace(/[\x00-\x1f\x7f-\x9f]/g, "?");

export const riskOf = (id) => RULES.find(([re]) => re.test(id.trim()))?.[1] ?? UNKNOWN;

export function exprRisk(expr) {
  const tokens = String(expr).match(/[()]|[^\s()]+/g) ?? [];
  let pos = 0;
  const is = (word) => tokens[pos]?.toUpperCase() === word;

  function parseOr() {
    let risk = parseAnd();
    while (is("OR")) {
      pos++;
      risk = Math.min(risk, parseAnd());
    }
    return risk;
  }

  function parseAnd() {
    let risk = parseAtom();
    while (is("AND")) {
      pos++;
      risk = Math.max(risk, parseAtom());
    }
    return risk;
  }

  function parseAtom() {
    const token = tokens[pos++];
    if (token === undefined || token === ")") throw new Error("unexpected token");
    if (token === "(") {
      const risk = parseOr();
      if (tokens[pos++] !== ")") throw new Error("unbalanced parentheses");
      return risk;
    }
    const risk = riskOf(token.replace(/\+$/, ""));
    if (is("WITH")) pos += 2;
    return risk;
  }

  try {
    const risk = parseOr();
    return pos === tokens.length ? risk : UNKNOWN;
  } catch {
    return UNKNOWN;
  }
}

export function licenseOf(pkg) {
  const l = pkg.license ?? pkg.licenses;
  if (typeof l === "string") return l;
  if (Array.isArray(l)) return l.map((x) => x.type ?? x).join(" OR ");
  return l?.type ?? "UNKNOWN";
}

function* walk(nodeModules, seen) {
  let real;
  try {
    real = realpathSync(nodeModules);
  } catch {
    return;
  }
  if (seen.has(real)) return;
  seen.add(real);
  for (const name of readdirSync(nodeModules)) {
    if (name === ".bin" || name === ".cache") continue;
    const dir = join(nodeModules, name);
    if (name === ".pnpm") {
      for (const store of readdirSync(dir)) yield* walk(join(dir, store, "node_modules"), seen);
      continue;
    }
    if (name.startsWith(".")) continue;
    let packages = [dir];
    if (name.startsWith("@")) {
      try {
        packages = readdirSync(dir).map((s) => join(dir, s));
      } catch {
        packages = [];
      }
    }
    for (const p of packages) {
      if (existsSync(join(p, "package.json"))) yield p;
      yield* walk(join(p, "node_modules"), seen);
    }
  }
}

// Search from the installed package up to this project, never a parent project.
// A nested copy wins over a hoisted one. Follow real paths for pnpm's store.
function enqueueDependencies(dirs, root, from, pkg) {
  // An external link starts a new lookup tree. Descendants can still use
  // dependencies hoisted to that package, but not its parent's packages.
  const boundary = from === root || from.startsWith(join(root, sep)) ? root : from;
  for (const name of Object.keys(pkg.dependencies ?? {})) {
    if (!/^(?:@[\w~-][\w.~-]*\/)?[\w~-][\w.~-]*$/.test(name)) continue;
    for (let dir = from; ; dir = dirname(dir)) {
      const candidate = join(dir, "node_modules", name);
      if (existsSync(join(candidate, "package.json"))) {
        dirs.set(candidate, { boundary, name });
        break;
      }
      if (dir === boundary) break;
    }
  }
}

export function scan(root, { production = false } = {}) {
  if (production) root = realpathSync(root);
  const nodeModules = join(root, "node_modules");
  if (!existsSync(nodeModules)) throw new Error(`no node_modules in ${root} (run npm install first)`);
  const results = [];
  const done = new Set();
  const selected = production ? new Map() : null;
  if (production) {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    enqueueDependencies(selected, root, root, pkg);
  }
  for (const dir of selected ? selected.keys() : walk(nodeModules, new Set())) {
    const entry = selected?.get(dir);
    const relative = entry?.name ?? dir.slice(nodeModules.length + 1);
    try {
      const real = realpathSync(dir);
      if (done.has(real)) continue;
      done.add(real);
      const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
      if (entry) enqueueDependencies(selected, entry.boundary, real, pkg);
      const license = clean(licenseOf(pkg));
      results.push({ name: clean(pkg.name ?? relative), version: clean(pkg.version ?? "?"), license, risk: exprRisk(license) });
    } catch {
      results.push({ name: clean(relative), version: "?", license: "UNPARSEABLE package.json", risk: UNKNOWN });
    }
  }
  return results;
}

const HELP = `licensecheck [dir] [--production] [--json] [--fail-on=strong|weak|unknown]
  Lists dependency licenses found in node_modules and flags copyleft / unknown ones.
  --production       only installed packages reachable through dependencies
  --fail-on=strong   exit 1 on strong copyleft: GPL, AGPL, SSPL (default)
  --fail-on=weak     also exit 1 on weak copyleft: LGPL, MPL, EPL
  --fail-on=unknown  also exit 1 on unknown / unparseable licenses
Exit: 0 ok, 1 policy violated, 2 error.`;

const FAILS = { strong: (risk) => risk === 2, weak: (risk) => risk === 1 || risk === 2, unknown: (risk) => risk >= 1 };

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log(HELP);
    process.exit(0);
  }
  if (args.includes("--version") || args.includes("-v")) {
    console.log(VERSION);
    process.exit(0);
  }
  const policy = args.find((a) => a.startsWith("--fail-on="))?.split("=")[1] ?? "strong";
  if (!FAILS[policy]) {
    console.error(`unknown --fail-on value "${policy}"\n${HELP}`);
    process.exit(2);
  }
  try {
    const packages = scan(args.find((a) => !a.startsWith("--")) ?? ".", { production: args.includes("--production") });
    if (args.includes("--json")) {
      console.log(JSON.stringify(packages, null, 2));
    } else {
      const counts = [0, 0, 0, 0];
      for (const p of packages) counts[p.risk]++;
      console.log(`${packages.length} packages: ${LABEL.map((l, i) => `${counts[i]} ${l}`).join(", ")}`);
      for (const p of packages.filter((x) => x.risk >= 1).sort((a, b) => b.risk - a.risk)) {
        console.log(`  [${LABEL[p.risk]}] ${p.name}@${p.version}  ${p.license}`);
      }
    }
    process.exit(packages.some((p) => FAILS[policy](p.risk)) ? 1 : 0);
  } catch (e) {
    console.error(clean(e.message));
    process.exit(2);
  }
}
