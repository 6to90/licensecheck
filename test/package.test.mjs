import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { realpathSync, mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("offline tarball install, CLI and agent comparison contract", t => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), "lc-install-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const pkg = JSON.parse(readFileSync("package.json"));
  assert.deepEqual(Object.keys(pkg.dependencies ?? {}), []);
  assert.deepEqual(Object.keys(pkg.optionalDependencies ?? {}), []);
  assert.deepEqual(Object.keys(pkg.peerDependencies ?? {}), []);
  const npmCli = process.env.npm_execpath;
  const npm = (...args) => execFileSync(npmCli ? process.execPath : "npm", [...(npmCli ? [npmCli] : []), ...args, "--offline", "--ignore-scripts", "--no-audit", "--no-fund"], { encoding: "utf8" });
  const [pack] = JSON.parse(npm("pack", "--json", "--pack-destination", dir));
  assert.deepEqual(pack.files.map(f => f.path).sort(), [
    "LICENSE", "README.md", "SPDX-DATA.md", "licensecheck.mjs", "package.json",
    ...["spdx.json","evidence.mjs","files.mjs","policy.mjs","report.mjs","scan.mjs","spdx.mjs"].map(f => "lib/" + f),
  ].sort());
  const install = join(dir,"tools");
  mkdirSync(install);
  npm("install", "--prefix", install, join(dir,pack.filename));
  const tree = JSON.parse(npm("ls", "--prefix", install, "--all", "--json"));
  assert.deepEqual(Object.keys(tree.dependencies), ["licensecheck"]);
  assert.deepEqual(tree.dependencies.licensecheck.dependencies ?? {}, {});
  const windows = process.platform === "win32";
  const cli = windows ? process.execPath : join(install,"node_modules/.bin/licensecheck");
  const entry = windows ? [join(install,"node_modules/licensecheck/licensecheck.mjs")] : [];
  assert.equal(execFileSync(cli, [...entry, "-v"], { encoding:"utf8" }).trim(), pkg.version);
  const root = join(dir,"app");
  const dep = join(root,"node_modules","a");
  mkdirSync(dep, { recursive:true });
  function audit(name, license, code) {
    writeFileSync(join(dep,"package.json"), JSON.stringify({ name:"a",version:"1",license }));
    const result = spawnSync(cli, [...entry, "--report=json","--",root], {encoding:"utf8"});
    assert.equal(result.status, code, result.stderr);
    const path = join(dir,name);
    writeFileSync(path,result.stdout);
    return path;
  }
  const before = audit("before","MIT",0);
  const after = audit("after","GPL-3.0-only",1);
  const partial = audit("partial","MIT WITH bogus",2);
  const compare = (...args) => spawnSync(process.execPath, ["skills/licensecheck-audit/scripts/compare.mjs", ...args], {encoding:"utf8"});
  assert.deepEqual(JSON.parse(compare(before,before).stdout), []);
  const [change] = JSON.parse(compare(before,after).stdout);
  assert.equal(change.before.status,"PASS");
  assert.equal(change.after.status,"VIOLATION");
  assert.equal(compare(before,partial).status,2);
  const bad = JSON.parse(readFileSync(before));
  bad.scope.managers = ["pnpm-lock.yaml"];
  writeFileSync(before, JSON.stringify(bad));
  assert.match(compare(before,after).stderr, /managers/);
  bad.scope.managers = [];
  bad.summary.counts[0] = 0;
  writeFileSync(before, JSON.stringify(bad));
  assert.equal(compare(before,after).status,2);
  bad.summary.counts[0] = 1;
  bad.summary.total = 0;
  writeFileSync(before, JSON.stringify(bad));
  assert.equal(compare(before,after).status,2);
});
