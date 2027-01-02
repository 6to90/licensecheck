import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, lstatSync, realpathSync, mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync, readFileSync } from "node:fs";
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
  const windows = process.platform === "win32";
  const shim = join(install,"node_modules/.bin/licensecheck");
  const cli = windows ? process.execPath : shim;
  const entry = windows ? [join(install,"node_modules/licensecheck/licensecheck.mjs")] : [];
  const version = () => execFileSync(cli, [...entry, "-v"], { encoding:"utf8" }).trim();
  if (process.env.LC_RC2_TARBALL) {
    npm("install", "--prefix", install, process.env.LC_RC2_TARBALL);
    assert.equal(version(),"2.0.0-rc.2");
  }
  npm("install", "--prefix", install, join(dir,pack.filename));
  const tree = JSON.parse(npm("ls", "--prefix", install, "--all", "--json"));
  assert.deepEqual(Object.keys(tree.dependencies), ["licensecheck"]);
  assert.deepEqual(tree.dependencies.licensecheck.dependencies ?? {}, {});
  assert.equal(version(), pkg.version);
  assert.ok(execFileSync(cli,[...entry,"--help"],{encoding:"utf8"}).includes("LICENSECHECK " + pkg.version));
  const missing = spawnSync(cli,[...entry,"--ci","--",dir],{encoding:"utf8"});
  assert.equal(missing.status,2);
  assert.match(JSON.parse(missing.stdout).errors[0].reason,/no node_modules/);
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
  const masked = ["A","B"].map(letter => audit(letter,"MIT OR LicenseRef-sk-" + letter.repeat(20),0));
  assert.deepEqual(readFileSync(masked[0]),readFileSync(masked[1]));
  assert.equal(compare(...masked).status,2);
  const bad = JSON.parse(readFileSync(before));
  const invalid = join(dir,"invalid");
  for (const [license,code] of [
    ["MIT AND GPL-3.0-only",1],
    ["MIT OR GPL-3.0-only AND MPL-2.0",0],
    ["(MIT OR GPL-3.0-only) AND GPL-2.0+ WITH Classpath-exception-2.0",1],
    ["SEE LICENSE IN terms.txt",0],
  ]) {
    const file = audit("compound",license,code);
    assert.deepEqual(JSON.parse(compare(file,file).stdout),[]);
    const report = JSON.parse(readFileSync(file));
    const p = report.packages[0];
    if (code) {
      p.status = report.policyStatus = "PASS";
      report.summary.violations = 0;
    } else {
      p.reasons.push(p.reasons[0]);
    }
    writeFileSync(invalid,JSON.stringify(report));
    assert.equal(compare(invalid,invalid).status,2,license);
  }
  const contradictory = JSON.parse(readFileSync(after));
  contradictory.packages[0].status = contradictory.policyStatus = "PASS";
  contradictory.summary.violations = 0;
  writeFileSync(invalid,JSON.stringify(contradictory));
  assert.equal(compare(invalid,invalid).status,2);
  const grant = {name:"a",version:"1",license:"GPL-3.0-only"};
  contradictory.packages[0].exception = grant;
  writeFileSync(invalid,JSON.stringify(contradictory));
  assert.equal(compare(invalid,invalid).status,2);
  contradictory.policy.exceptions = [grant];
  writeFileSync(invalid,JSON.stringify(contradictory));
  assert.deepEqual(JSON.parse(compare(invalid,invalid).stdout),[]);
  writeFileSync(invalid, JSON.stringify(bad).replace('"scanStatus":','"scanStatus":"PARTIAL","scanStatus":'));
  assert.equal(compare(invalid,invalid).status,2);
  for (const corrupt of [r => delete r.scope.managers, r => delete r.scope.duplicates, r => r.policy = {},
    r => delete r.packages[0].direct, r => r.packages[0].reasons = [], r => r.packages[0].evidence = [{invalid:true}]]) {
    const copy = structuredClone(bad);
    corrupt(copy);
    writeFileSync(invalid,JSON.stringify(copy));
    assert.equal(compare(invalid,invalid).status,2);
  }
  writeFileSync(invalid,JSON.stringify(bad,null,2));
  assert.deepEqual(JSON.parse(compare(before,invalid).stdout),[]);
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
  npm("uninstall","--prefix",install,"licensecheck");
  for (const path of [join(install,"node_modules/licensecheck"),shim,shim+".cmd",shim+".ps1"])
    assert.equal(lstatSync(path,{throwIfNoEntry:false}),undefined,path);
  assert.ok(existsSync(join(dep,"package.json")));
});

test("project skill installation is explicit, self-contained and never replaces existing files", t => {
  const tmp = mkdtempSync(join(tmpdir(),"lc-skills-"));
  t.after(() => rmSync(tmp,{recursive:true}));
  const install = (id, root) => spawnSync(process.execPath, ["tools/install-skill.mjs",id,root]);
  for (const [client,parent] of [["codex",".agents"],["claude",".claude"],["cursor",".cursor"]]) {
    assert.equal(install(client,tmp).status,0);
    const target = join(tmp,parent,"skills/licensecheck-audit");
    for (const file of ["SKILL.md","scripts/compare.mjs"])
      assert.deepEqual(readFileSync(join(target,file)), readFileSync(join("skills/licensecheck-audit",file)));
    writeFileSync(join(target,"SKILL.md"),"existing");
    assert.equal(install(client,tmp).status,2);
    assert.equal(readFileSync(join(target,"SKILL.md"),"utf8"),"existing");
  }
  const unsafe = join(tmp,"another");
  mkdirSync(unsafe);
  symlinkSync(tmp,join(unsafe,".claude"),"dir");
  assert.equal(install("claude",unsafe).status,2);
  assert.equal(install("unknown",tmp).status,2);
});
