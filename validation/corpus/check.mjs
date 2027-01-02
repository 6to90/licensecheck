import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const load = name => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const { packages } = load("package-lock.json");
const sources = load("upstream.json");
const cli = fileURLToPath(new URL("../../licensecheck.mjs", import.meta.url));
const root = mkdtempSync(join(realpathSync(tmpdir()), "lc-public-"));
const npm = (...args) => execFileSync("npm", [...args, "--ignore-scripts", "--no-audit", "--no-fund"], {cwd:root, encoding:"utf8"});
const rows = [];
const audit = dir => {
  const r = spawnSync(process.execPath, [cli, "--ci", "--", dir], {encoding:"utf8"});
  const report = JSON.parse(r.stdout);
  assert.equal(report.scanStatus, "COMPLETE", r.stderr);
  assert.equal(r.status, report.summary.violations ? 1 : 0);
  return report;
};

try {
  for (const [path, item] of Object.entries(packages)) {
    if (!path) continue;
    assert.ok(item.resolved.startsWith("https://registry.npmjs.org/") && item.integrity.startsWith("sha512-"));
  }
  for (const name of ["package.json","package-lock.json"]) copyFileSync(new URL(name,import.meta.url), join(root,name));
  npm("ci", "--install-strategy=nested", "--prefer-offline");
  const inventory = npm("ls", "--offline", "--all", "--parseable").trim().split(/\r?\n/).slice(1)
    .map(p => relative(root,p)).sort();
  const report = audit(root);
  const saved = join(root,"report.json");
  writeFileSync(saved, JSON.stringify(report));
  const compare = fileURLToPath(new URL("../../skills/licensecheck-audit/scripts/compare.mjs", import.meta.url));
  assert.deepEqual(JSON.parse(execFileSync(process.execPath, [compare, saved, saved])), []);
  assert.deepEqual(report.packages.map(p => p.path).sort(), inventory);
  assert.deepEqual(Object.keys(packages).filter(Boolean).sort(), inventory);
  for (const p of report.packages) {
    assert.equal(p.version, packages[p.path].version);
    assert.equal(p.license, packages[p.path].license.replace(/^\((.*)\)$/, "$1"));
  }
  const direct = Object.keys(packages[""].dependencies).sort();
  assert.deepEqual(sources.map(s => s.name).sort(), direct);
  assert.equal(new Set(sources.map(s => s.repo)).size, direct.length);
  for (const name of direct) {
    // Move each complete nested subtree to an isolated consumer without the lock oracle.
    assert.match(name,/^[a-z][a-z0-9-]*$/);
    const dir = join(root,"isolated",name);
    const path = "node_modules/" + name;
    mkdirSync(join(dir,"node_modules"), {recursive:true});
    renameSync(join(root,path),join(dir,path));
    const single = audit(dir);
    const subset = report.packages.filter(p => p.path === path || p.path.startsWith(path + "/"));
    const fields = ({path,name,version,license,risk,status}) => [path,name,version,license,risk,status];
    assert.deepEqual(single.packages.map(fields),subset.map(fields));
    const p = single.packages.find(p => p.path === path);
    const s = sources.find(s => s.name === name);
    const matched = p.evidence.some(e => !e.source.includes("#") &&
      createHash("sha256").update(readFileSync(join(dir,path,e.source))).digest("hex") === s.sha256);
    const verdict = s.license === "NOASSERTION" ? "unresolved" : s.license === p.license ? "exact" : "review";
    rows.push([name+"@"+p.version, single.summary.total, p.license, single.policyStatus,
      "["+s.license+"](https://github.com/"+s.repo+"/blob/"+s.ref+"/"+s.path+")", matched ? "same" : "different", verdict]);
  }
  console.log("# Public release corpus\n");
  console.log(rows.length+" isolated installations, "+inventory.length+" package paths. Combined result "+report.scanStatus+" / "+report.policyStatus+".\n");
  console.log("|Release|Paths|Primary expression|Tree policy|GitHub Licensee|File SHA-256|ID comparison|\n|---|---:|---|---|---|---|---|");
  for (const row of rows) console.log("|"+row.join("|")+"|");
} finally {
  rmSync(root, {recursive:true,force:true});
}
