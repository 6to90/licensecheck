import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { riskOf, exprRisk, licenseOf, scan } from "./licensecheck.mjs";

assert.equal(riskOf("MIT"), 0); assert.equal(riskOf("Apache-2.0"), 0); assert.equal(riskOf("BSD-3-Clause"), 0);
assert.equal(riskOf("LGPL-3.0-only"), 1); assert.equal(riskOf("MPL-2.0"), 1);
assert.equal(riskOf("GPL-3.0"), 2); assert.equal(riskOf("AGPL-3.0-or-later"), 2);
assert.equal(riskOf("SEE LICENSE IN LICENSE.md"), 3);
assert.equal(exprRisk("MIT OR GPL-3.0"), 0, "OR: licensee picks the permissive one");
assert.equal(exprRisk("MIT AND GPL-3.0"), 2, "AND: both apply, worst wins");
assert.equal(exprRisk("(MIT OR Apache-2.0)"), 0);
assert.equal(licenseOf({ license: { type: "ISC" } }), "ISC");
assert.equal(licenseOf({ licenses: [{ type: "MIT" }, { type: "GPL-2.0" }] }), "MIT OR GPL-2.0");
assert.equal(licenseOf({}), "UNKNOWN");

const root = mkdtempSync(join(tmpdir(), "lc-"));
const add = (dir, pkg) => { mkdirSync(join(root, "node_modules", dir), { recursive: true }); writeFileSync(join(root, "node_modules", dir, "package.json"), JSON.stringify(pkg)); };
add("a", { name: "a", version: "1.0.0", license: "MIT" });
add("@s/b", { name: "@s/b", version: "2.0.0", license: "GPL-3.0" });
add("c", { name: "c", version: "0.1.0" });
const r = scan(root);
assert.deepEqual(r.map((p) => [p.name, p.risk]).sort(), [["@s/b", 2], ["a", 0], ["c", 3]], "scoped + missing license handled");
assert.throws(() => scan(mkdtempSync(join(tmpdir(), "lc-"))), /no node_modules/);
console.log("ok");
