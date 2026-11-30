#!/usr/bin/env node
// licensecheck [dir] [--json] : list dependency licenses in node_modules and flag copyleft/unknown. Zero dependencies.
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

// risk: 0 permissive, 1 weak copyleft, 2 strong copyleft, 3 unknown
const RULES = [
  [/^(?:A?GPL|SSPL|OSL|EUPL|CC-BY-NC)/i, 2],
  [/^(?:LGPL|MPL|EPL|CDDL|CC-BY-SA)/i, 1],
  [/^(?:MIT|ISC|BSD|APACHE|0BSD|UNLICENSE|CC0|BLUEOAK|PYTHON|ZLIB|WTFPL|CC-BY-[34]|PSF|OFL)/i, 0],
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

function* packages(nm) {
  for (const name of readdirSync(nm)) {
    if (name.startsWith(".")) continue;
    if (name.startsWith("@")) for (const sub of readdirSync(join(nm, name))) yield join(nm, name, sub);
    else yield join(nm, name);
  }
}

export function scan(root) {
  const nm = join(root, "node_modules");
  if (!existsSync(nm)) throw new Error(`no node_modules in ${root} (run npm install first)`);
  const out = [];
  for (const dir of packages(nm)) {
    try {
      const p = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
      const license = licenseOf(p);
      out.push({ name: p.name, version: p.version, license, risk: exprRisk(license) });
    } catch { /* not a package dir (e.g. .bin entries, partial installs) */ }
  }
  return out;
}

const LABEL = ["permissive", "weak copyleft", "STRONG COPYLEFT", "unknown"];
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) { // realpath: npx runs us via a symlink
  const args = process.argv.slice(2);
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
    process.exit(pkgs.some((p) => p.risk === 2) ? 1 : 0);
  } catch (e) { console.error(e.message); process.exit(2); }
}
