#!/usr/bin/env node
// licensecheck [dir] [--json] : list dependency licenses in node_modules and flag copyleft/unknown. Zero dependencies.
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

// risk: 0 permissive, 1 weak copyleft, 2 strong copyleft, 3 unknown
const RULES = [
  [/^UNLICENSED$/i, 3], // npm's "UNLICENSED" = proprietary, must not match the "UNLICENSE" (public domain) rule
  [/^(?:A?GPL|SSPL|OSL|EUPL|CC-BY-NC)/i, 2], // copyleft stays prefix-matched on purpose: err on the side of flagging
  [/^(?:LGPL|MPL|EPL|CDDL|CC-BY-SA)/i, 1],
  // permissive must match the WHOLE id (plus optional version/variant suffix), never a bare prefix
  [/^(?:MIT|ISC|BSD|APACHE|0BSD|UNLICENSE|CC0|BLUEOAK|PYTHON|ZLIB|WTFPL|CC-BY-[34]|PSF|OFL)(?:[-.+][\w.+-]*)?$/i, 0],
];
export const riskOf = (id) => (RULES.find(([re]) => re.test(id.trim()))?.[1] ?? 3);

// "A OR B" -> licensee may pick, so best case; "A AND B" -> both apply, so worst case.
// shortcut: parentheses are stripped, not nested-parsed; upgrade if real packages need it.
export function exprRisk(expr) {
  const flat = String(expr).replace(/[()]/g, "").replace(/\+$/, "");
  return Math.min(...flat.split(/\s+OR\s+/i).map((o) => Math.max(...o.split(/\s+AND\s+/i).map(riskOf))));
}

export function licenseOf(pkg) {
  const l = pkg.license ?? pkg.licenses;
  if (typeof l === "string") return l;
  if (Array.isArray(l)) return l.map((x) => x.type ?? x).join(" OR ");
  return l?.type ?? "UNKNOWN";
}

const clean = (v) => String(v).replace(/[\x00-\x1f\x7f-\x9f]/g, "?"); // package.json is untrusted: no terminal escapes

// Recurse into nested node_modules and the pnpm store; realpath-dedupe so symlinks cannot loop.
function* walk(nm, seen) {
  let real;
  try { real = realpathSync(nm); } catch { return; }
  if (seen.has(real)) return;
  seen.add(real);
  for (const name of readdirSync(nm)) {
    if (name === ".bin" || name === ".cache") continue;
    const dir = join(nm, name);
    if (name === ".pnpm") { for (const s of readdirSync(dir)) yield* walk(join(dir, s, "node_modules"), seen); continue; }
    if (name.startsWith(".")) continue;
    let dirs = [dir];
    if (name.startsWith("@")) { try { dirs = readdirSync(dir).map((s) => join(dir, s)); } catch { dirs = []; } }
    for (const d of dirs) {
      if (existsSync(join(d, "package.json"))) yield d;
      yield* walk(join(d, "node_modules"), seen);
    }
  }
}

export function scan(root) {
  const nm = join(root, "node_modules");
  if (!existsSync(nm)) throw new Error(`no node_modules in ${root} (run npm install first)`);
  const out = [], done = new Set();
  for (const dir of walk(nm, new Set())) {
    const real = realpathSync(dir);
    if (done.has(real)) continue;
    done.add(real);
    try {
      const p = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
      const license = clean(licenseOf(p));
      out.push({ name: clean(p.name), version: clean(p.version), license, risk: exprRisk(license) });
    } catch { // unreadable package.json must not pass silently: surface as unknown
      out.push({ name: clean(dir.slice(nm.length + 1)), version: "?", license: "UNPARSEABLE package.json", risk: 3 });
    }
  }
  return out;
}

const LABEL = ["permissive", "weak copyleft", "STRONG COPYLEFT", "unknown"];
const HELP = `licensecheck [dir] [--json] [--fail-on=strong|weak|unknown]
  Lists dependency licenses found in node_modules and flags copyleft / unknown ones.
  --fail-on=strong   exit 1 on strong copyleft: GPL, AGPL, SSPL (default)
  --fail-on=weak     also exit 1 on weak copyleft: LGPL, MPL, EPL
  --fail-on=unknown  also exit 1 on unknown / unparseable licenses
Exit: 0 ok, 1 policy violated, 2 error.`;
const THRESHOLD = { strong: (r) => r === 2, weak: (r) => r === 1 || r === 2, unknown: (r) => r >= 1 };
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) { // realpath: npx runs us via a symlink
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) { console.log(HELP); process.exit(0); }
  const policy = args.find((a) => a.startsWith("--fail-on="))?.split("=")[1] ?? "strong";
  if (!THRESHOLD[policy]) { console.error(`unknown --fail-on value "${policy}"\n${HELP}`); process.exit(2); }
  try {
    const pkgs = scan(args.find((a) => !a.startsWith("--")) ?? ".");
    if (args.includes("--json")) console.log(JSON.stringify(pkgs, null, 2));
    else {
      const counts = [0, 0, 0, 0];
      pkgs.forEach((p) => counts[p.risk]++);
      console.log(`${pkgs.length} packages: ` + LABEL.map((l, i) => `${counts[i]} ${l}`).join(", "));
      for (const p of pkgs.filter((x) => x.risk >= 1).sort((a, b) => b.risk - a.risk))
        console.log(`  [${LABEL[p.risk]}] ${p.name}@${p.version}  ${p.license}`);
    }
    process.exit(pkgs.some((p) => THRESHOLD[policy](p.risk)) ? 1 : 0);
  } catch (e) { console.error(clean(e.message)); process.exit(2); }
}
