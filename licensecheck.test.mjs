import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { exprRisk, licenseOf, riskOf, scan } from "./licensecheck.mjs";

for (const id of ["MIT", "Apache-2.0", "BSD-3-Clause", "ISC", "OFL-1.1", "CC0-1.0", "Apache-2.0+", "CC-BY-4.0", "UNLICENSE"]) assert.equal(riskOf(id), 0, id);
for (const id of ["LGPL-3.0-only", "MPL-2.0", "EPL-2.0"]) assert.equal(riskOf(id), 1, id);
for (const id of ["GPL-3.0", "AGPL-3.0-or-later", "SSPL-1.0", "CC-BY-NC-4.0"]) assert.equal(riskOf(id), 2, id);
for (const id of ["SEE LICENSE IN LICENSE.md", "UNLICENSED", "MITRE-Proprietary", "FSL-1.1-MIT"]) assert.equal(riskOf(id), 3, id);

assert.equal(exprRisk("MIT OR GPL-3.0"), 0);
assert.equal(exprRisk("MIT AND GPL-3.0"), 2);
assert.equal(exprRisk("(MIT OR Apache-2.0)"), 0);
assert.equal(exprRisk("(MIT OR Apache-2.0) AND GPL-3.0"), 2);
assert.equal(exprRisk("MIT AND (GPL-3.0 OR BSD-3-Clause)"), 0);
assert.equal(exprRisk("(GPL-3.0 OR LGPL-3.0) AND MIT"), 1);
assert.equal(exprRisk("MIT OR GPL-3.0 AND Apache-2.0"), 0);
assert.equal(exprRisk("GPL-2.0 WITH Classpath-exception-2.0"), 2);
assert.equal(exprRisk("GPL-2.0+ OR MIT"), 0);
assert.equal(exprRisk("Apache 2.0"), 3);
assert.equal(exprRisk("(MIT"), 3);
assert.equal(exprRisk("MIT)"), 3);
assert.equal(exprRisk("MIT OR"), 3);
assert.equal(exprRisk(""), 3);

assert.equal(licenseOf({ license: { type: "ISC" } }), "ISC");
assert.equal(licenseOf({ licenses: [{ type: "MIT" }, { type: "GPL-2.0" }] }), "MIT OR GPL-2.0");
assert.equal(licenseOf({}), "UNKNOWN");

const root = mkdtempSync(join(tmpdir(), "lc-"));
const add = (dir, pkg, raw) => {
  mkdirSync(join(root, "node_modules", dir), { recursive: true });
  writeFileSync(join(root, "node_modules", dir, "package.json"), raw ?? JSON.stringify(pkg));
};
add("a", { name: "a", version: "1.0.0", license: "MIT" });
add("@s/b", { name: "@s/b", version: "2.0.0", license: "GPL-3.0" });
add("c", { name: "c", version: "0.1.0" });
add("a/node_modules/deep", { name: "deep", version: "1.0.0", license: "AGPL-3.0" });
add("broken", null, "{ nope");
add("evil", { name: "evil\u001b[31m", version: "1.0.0", license: "MIT" });
add("noname", { version: "1.0.0", license: "MIT" });
const found = scan(root);
const byName = Object.fromEntries(found.map((p) => [p.name, p.risk]));
assert.equal(byName["@s/b"], 2);
assert.equal(byName.a, 0);
assert.equal(byName.c, 3);
assert.equal(byName.deep, 2);
assert.equal(byName.broken, 3);
assert.equal(byName.noname, 0);
assert.ok(found.every((p) => !p.name.includes("\u001b")));
assert.throws(() => scan(mkdtempSync(join(tmpdir(), "lc-empty-"))), /no node_modules/);

const script = fileURLToPath(new URL("./licensecheck.mjs", import.meta.url));
const link = join(mkdtempSync(join(tmpdir(), "lc-link-")), "licensecheck");
symlinkSync(script, link);
const cli = (...args) => spawnSync(process.execPath, [link, ...args], { encoding: "utf8" });
assert.equal(cli("--help").status, 0);
assert.match(cli("--version").stdout, /^\d+\.\d+\.\d+/);
const viaLink = cli(root);
assert.equal(viaLink.status, 1);
assert.match(viaLink.stdout, /STRONG COPYLEFT/);
assert.equal(cli(root, "--json").status, 1);
assert.equal(cli(join(root, "missing")).status, 2);
assert.equal(cli("--fail-on=bogus").status, 2);

assert.equal(cli(root, "--production").status, 2); // no root package.json
const manifest = (dependencies) => writeFileSync(join(root, "package.json"),
  JSON.stringify({ dependencies, devDependencies: { "@s/b": "*", shared: "*" } }));
manifest({});
assert.deepEqual(JSON.parse(cli(root, "--production", "--json").stdout), []);
add("app", { name: "app", license: "MIT", dependencies: { shared: "*", child: "*" } });
add("shared", { name: "shared", license: "ISC", dependencies: { app: "*" } });
add("child", { name: "child", version: "2", license: "GPL-3.0" });
add("app/node_modules/child", { name: "child", version: "1", license: "MIT" });
manifest({ app: "*" });
const prod = cli("--production", root, "--json");
assert.equal(prod.status, 0, prod.stderr);
assert.deepEqual(JSON.parse(prod.stdout).map((p) => p.name).sort(), ["app", "child", "shared"]);
assert.equal(JSON.parse(prod.stdout).find((p) => p.name === "child").version, "1");
assert.equal(cli(root).status, 1); // the full scan still sees dev and unused packages
manifest({ "@s/b": "*" });
assert.equal(cli(root, "--production").status, 1);
manifest({ broken: "*" });
assert.equal(cli(root, "--production", "--fail-on=unknown").status, 1);
add(".pnpm/linked/node_modules/linked", { name: "linked", dependencies: { sibling: "*" }, license: "MIT" });
add(".pnpm/linked/node_modules/sibling", { name: "sibling", license: "ISC" });
symlinkSync(join(root, "node_modules/.pnpm/linked/node_modules/linked"), join(root, "node_modules/linked"), "junction");
manifest({ linked: "*" });
assert.deepEqual(scan(root, { production: true }).map((p) => p.name).sort(), ["linked", "sibling"]);

// Follow a linked project and its own hoisted dependencies, but stop at its root.
const outside = mkdtempSync(join(tmpdir(), "lc-outside-"));
const external = join(outside, "library");
const writePkg = (dir, name, license, dependencies = {}) => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name, license, dependencies }));
};
writePkg(external, "library", "MIT", { direct: "*", unrelated: "*" });
writePkg(join(external, "node_modules/direct"), "direct", "ISC", { hoisted: "*" });
writePkg(join(external, "node_modules/hoisted"), "hoisted", "GPL-3.0");
writePkg(join(outside, "node_modules/unrelated"), "unrelated", "MIT");
symlinkSync(external, join(root, "node_modules/library"), "junction");
manifest({ library: "*" });
const linked = cli(root, "--production", "--json");
assert.equal(linked.status, 1, linked.stderr);
assert.deepEqual(JSON.parse(linked.stdout).map((p) => p.name).sort(), ["direct", "hoisted", "library"]);

const permissive = mkdtempSync(join(tmpdir(), "lc-ok-"));
mkdirSync(join(permissive, "node_modules", "m"), { recursive: true });
writeFileSync(join(permissive, "node_modules", "m", "package.json"), JSON.stringify({ name: "m", version: "1.0.0", license: "MPL-2.0" }));
assert.equal(cli(permissive).status, 0);
assert.equal(cli(permissive, "--fail-on=weak").status, 1);
console.log("ok");
