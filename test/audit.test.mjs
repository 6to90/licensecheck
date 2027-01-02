import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inspect } from "../lib/scan.mjs";

const cli = fileURLToPath(new URL("../licensecheck.mjs", import.meta.url));
function fixture(t) {
  const parent = mkdtempSync(join(tmpdir(), "lc-audit-"));
  t.after(() => rmSync(parent, { recursive: true }));
  const root = join(parent, "app");
  mkdirSync(join(root, "node_modules"), { recursive: true });
  function put(path, data) {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, typeof data === "string" || Buffer.isBuffer(data) ? data : JSON.stringify(data));
    return file;
  }
  const add = (name, license, version = "1", path = "node_modules/" + name) =>
    put(path + "/package.json", { name, license, version });
  const link = (to, path) => symlinkSync(join(root, to), join(root, path), to.endsWith(".json") ? "file" : "dir");
  const run = (...args) => spawnSync(process.execPath, [cli, root, ...args], { encoding: "utf8", timeout: 15000, maxBuffer: 8 * 1024 * 1024 });
  function audit(status, ...args) {
    const result = run("--ci", ...args);
    assert.equal(result.status, status, result.stderr);
    return JSON.parse(result.stdout);
  }
  return { root, put, add, link, run, audit };
}

test("deterministic reports, versioned policy contract and legacy JSON", t => {
  const { add, put, run, audit } = fixture(t);
  add("x", "GPL-3.0 AND LicenseRef-local");
  add("y", "GPL-3.0 OR MIT");
  const a = audit(1);
  assert.deepEqual(a, audit(1));
  assert.equal(a.schemaVersion, 1);
  assert.equal(a.policyStatus, "VIOLATION");
  assert.equal(a.scanStatus, "COMPLETE");
  assert.deepEqual(a.summary.counts, [1,0,0,1]);
  assert.equal(a.packages[1].status, "PASS");
  assert.deepEqual(JSON.parse(run("--json").stdout), a.packages);
  assert.deepEqual(JSON.parse(run("--report=json").stdout), a);
  const file = put("policy.json", { exceptions: [{name:"x", license:"GPL-3.0 AND LicenseRef-local"}] });
  const excepted = audit(0, "--policy", file);
  assert.equal(excepted.packages[0].exception.name, "x");
  assert.match(run("--policy", file, "--markdown").stdout, /Exception/);
  assert.match(run("--detail", "--no-color").stdout, /Evidence/);
  assert.doesNotMatch(run("--summary").stdout, /x@1/);
});

test("unclassified terms, missing data, deny list and strict", t => {
  const { add, audit, put } = fixture(t);
  for (const [i,id] of [undefined,"UNLICENSED","Proprietary","Custom","LicenseRef-test","FSL-1.1-MIT"].entries()) add("u"+i, id);
  assert.equal(audit(0).policyStatus, "WARNING");
  assert.equal(audit(1, "--strict").summary.violations, 6);
  assert.equal(audit(1, "--fail-on=unknown").summary.violations, 6);
  add("mit", "MIT");
  const policy = put("rules", {deny:["MIT"]});
  assert.equal(audit(1, "--policy="+policy).summary.violations, 1);
});

test("bad arguments, duplicate JSON keys and inherited keys fail closed", t => {
  const { audit, put } = fixture(t);
  for (const flag of ["--stirct","--fail-on=constructor","--fail-on=strong=bad","--fail-on=__proto__","--toString","--ci"])
    assert.equal(audit(2, flag).scanStatus, "FAILED");
  for (const raw of ['{"deny":["MIT"],"d\\u0065ny":["ISC"]}', '{"__proto__":{}}', '{"strict":1}', "bad", " ".repeat(65537)])
    assert.equal(audit(2, "--policy", put("rules", raw)).policyStatus, "INDETERMINATE");
});

test("workspace, scoped, nested, pnpm, peer, duplicate links and cycles", t => {
  const { put, add, link, audit } = fixture(t);
  put("package.json", { workspaces:["packages/*"], dependencies:{a:"1"}, peerDependencies:{"@s/b":"*"}, devDependencies:{a:"1"}, optionalDependencies:{c:"1"} });
  add("a","MIT");
  add("@s/b","ISC");
  add("c","MIT","1","node_modules/.pnpm/c@1/node_modules/c");
  add("a","GPL-2.0","2","node_modules/a/node_modules/a");
  add("a","MIT","1","packages/w/node_modules/a");
  link("node_modules/.pnpm/c@1/node_modules/c", "node_modules/c");
  link("node_modules/a", "node_modules/a/node_modules/loop");
  const a = audit(1);
  assert.equal(a.scanStatus, "COMPLETE");
  assert.equal(a.scope.duplicates, 2);
  assert.equal(a.summary.total, 5);
  assert.deepEqual(a.packages.find(p => p.name === "@s/b").direct, ["peerDependencies"]);
  assert.deepEqual(a.packages.find(p => p.name === "c").direct, ["optionalDependencies"]);
  assert.deepEqual(a.packages.find(p => p.path === "node_modules/a").direct, ["dependencies","devDependencies"]);
});

test("license files, lock and legacy conflicts stay visible", t => {
  const { put, add, audit } = fixture(t);
  add("x", "MIT");
  add("y", undefined);
  put("node_modules/y/COPYING", "SPDX-License-Identifier: ISC");
  put("node_modules/y/NOTICE", "mentions MIT in passing");
  put("node_modules/x/LICENSE.md", "SPDX-License-Identifier: GPL-3.0");
  put("package-lock.json", {lockfileVersion:3,packages:{"node_modules/x":{version:"1",license:"MIT"}}});
  put("node_modules/z/package.json", {name:"z",version:"1",license:"ISC",licenses:[{type:"MIT"}]});
  const a = audit(2);
  assert.equal(a.scanStatus, "PARTIAL");
  assert.equal(a.policyStatus, "INDETERMINATE");
  assert.equal(a.errors.length, 2);
  assert.equal(a.packages[0].evidence.length, 3);
  assert.equal(a.packages[0].status, "INDETERMINATE");
  assert.equal(a.packages[1].license, "ISC");
});

test("outside package, scope, manifest, evidence, loop and broken symlink", t => {
  const { root, put, add, link, run, audit } = fixture(t);
  add("safe","MIT");
  put("../outside/package.json", { name:"SECRET_OUTSIDE", version:"1", license:"MIT" });
  link("../outside", "node_modules/escape");
  link("../outside", "node_modules/@escape");
  link("../outside/package.json", "node_modules/safe/LICENSE");
  mkdirSync(join(root,"node_modules/linked"));
  link("../outside/package.json", "node_modules/linked/package.json");
  link("node_modules/loop", "node_modules/loop");
  link("absent", "node_modules/broken");
  const a = audit(2);
  assert.equal(a.errors.length, 6);
  assert.doesNotMatch(JSON.stringify(a) + run("--detail").stderr, /SECRET_OUTSIDE/);
});

test("malformed metadata, missing dependencies, limits and PnP never pass", t => {
  const { put, add, audit } = fixture(t);
  put("package.json", {dependencies:{missing:"1"}});
  put(".pnp.cjs", "throw Error('must never execute')");
  add("bad","MIT WITH bogus");
  put("node_modules/a/package.json", "{bad");
  put("node_modules/b/package.json", Buffer.from([255]));
  put("node_modules/c/package.json", " ".repeat(1048577));
  put("node_modules/d/package.json", '{"license":"GPL-2.0","license":"MIT"}');
  put("node_modules/e/package.json", '{"a":' + "[".repeat(64) + "]".repeat(64) + "}");
  put("node_modules/empty/README","");
  const a = audit(2);
  assert.equal(a.scanStatus, "PARTIAL");
  assert.equal(a.errors.length, 9);
});

test("read denial on non-root hosts, invalid workspaces and no shell execution", t => {
  const { root, put, add, audit } = fixture(t);
  const file = add("a","MIT");
  const before = readFileSync(file);
  put("package.json", {workspaces:["../outside"]});
  put("node_modules/a/index.js","throw Error('must never execute')");
  const windows = process.platform === "win32";
  const user = windows && execFileSync("whoami", {encoding:"utf8"}).trim();
  if (windows) execFileSync("icacls", [file, "/deny", user + ":(R)"]);
  else chmodSync(file,0);
  try {
    const a = audit(2);
    assert.ok(a.errors.length >= (process.getuid?.() === 0 ? 1 : 2));
  } finally {
    if (windows) execFileSync("icacls", [file, "/remove:d", user]);
    else chmodSync(file,0o600);
  }
  assert.deepEqual(readFileSync(file), before);
  assert.equal(inspect(root).packages.length, 1);
});

test("terminal control and Markdown fence injection", t => {
  const { add, run } = fixture(t);
  add("x\n~~~\n<img src=x>\x1b[31m", "MIT", "1", "node_modules/unsafe");
  const md = run("--markdown");
  assert.equal(md.status, 2);
  assert.equal(md.stdout.match(/~~~/g).length, 2);
  assert.doesNotMatch(run("--detail").stdout, /\x1b|<img/);
});

test("large piped report is intact and sorted", t => {
  const { add, audit } = fixture(t);
  for (let i = 0; i < 1000; i++) add("p"+i, "Apache-2.0");
  const a = audit(0);
  assert.equal(a.packages.length, 1000);
  assert.equal(a.packages.at(-1).name, "p999");
});

test("unreadable manifests and NOTICE-only evidence cannot inflate permissive counts", t => {
  const { add, put, audit } = fixture(t);
  put("package.json", {workspaces:["missing/*"]});
  put("node_modules/a/package.json", "{");
  put("node_modules/a/COPYING", "SPDX-License-Identifier: MIT");
  add("b", undefined);
  put("node_modules/b/NOTICE", "SPDX-License-Identifier: MIT");
  const result = audit(2);
  assert.deepEqual(result.summary.counts,[0,0,0,2]);
  assert.equal(result.errors.at(-1).source,"missing/*");
  assert.ok(result.packages.every(p => p.status === "INDETERMINATE" && p.evidence.length === 1));
});

test("credential-shaped metadata is suppressed across output formats", t => {
  const { add, run } = fixture(t);
  const sample = "npm_" + "A".repeat(36);
  add(sample, "MIT", "1", "node_modules/" + sample);
  for (const flag of ["--detail", "--markdown", "--json", "--ci"]) {
    const r = run(flag);
    assert.equal(r.status, 2);
    assert.ok(!(r.stdout + r.stderr).includes(sample));
  }
});

test("excess evidence and unsupported workspace breadth report incomplete scope", t => {
  const { put, add, audit } = fixture(t);
  put("package.json", {workspaces:Array(101).fill("packages/*")});
  add("a","MIT");
  for (let i = 0; i < 17; i++) put("node_modules/a/LICENSE-" + i, "terms");
  const result = audit(2);
  assert.equal(result.scanStatus, "PARTIAL");
  assert.equal(result.errors.length, 2);
});

test("nested discovery follows the filesystem's case rules", t => {
  const { root, add, run } = fixture(t);
  add("x", "MIT");
  add("restricted", "GPL-3.0-only", "1", "node_modules/x/Node_Modules/restricted");
  let visible = true;
  try { readFileSync(join(root,"node_modules/x/node_modules/restricted/package.json")); }
  catch (e) { assert.equal(e.code, "ENOENT"); visible = false; }
  const r = run("--strict","--ci");
  assert.equal(r.status, visible ? 1 : 0);
  assert.equal(JSON.parse(r.stdout).summary.total, visible ? 2 : 1);
});

test("lock evidence must describe the same installed identity and a supported format", t => {
  const { add, put, audit } = fixture(t);
  add("x", undefined);
  for (const [lockfileVersion,name,exit] of [[1,"x",1],[999,"x",1],["bad","x",1],[2,"other",1],[3,"other",1],[2,"x",0],[3,undefined,0]]) {
    put("package-lock.json",{lockfileVersion,packages:{"node_modules/x":{name,version:"1",license:"MIT"}}});
    const a = audit(exit,"--strict");
    assert.equal(a.packages[0].license, exit ? "UNKNOWN" : "MIT");
    assert.equal(a.scanStatus, exit && lockfileVersion !== 1 ? "PARTIAL" : "COMPLETE");
  }
});

test("an omitted lock name inherits its install path, while aliases require the actual name", t => {
  const { add, put, audit } = fixture(t);
  add("@team/real", undefined, "1", "node_modules/alias");
  add("@team/direct", undefined);
  const packages = {
    "node_modules/alias": {version:"1",license:"MIT"},
    "node_modules/@team/direct": {version:"1",license:"ISC"}
  };
  put("package-lock.json",{lockfileVersion:3,packages});
  const mismatch = audit(1,"--strict");
  assert.equal(mismatch.scanStatus,"PARTIAL");
  assert.equal(mismatch.packages.find(p => p.name === "@team/real").risk,3);
  packages["node_modules/alias"].name = "@team/real";
  put("package-lock.json",{lockfileVersion:3,packages});
  assert.equal(audit(0,"--strict").policyStatus,"PASS");
});

test("a malformed optional override cannot hide a required dependency", t => {
  const { add, put, audit } = fixture(t);
  add("x","MIT");
  put("package.json",{dependencies:{required:"*"},optionalDependencies:{required:null}});
  const report = audit(2,"--strict");
  assert.equal(report.scanStatus,"PARTIAL");
  assert.ok(report.errors.some(e => e.reason === "invalid dependency map"));
});

test("a lock link placeholder cannot grant terms to an installed package", t => {
  const { add, put, audit } = fixture(t);
  add("x",undefined);
  put("package-lock.json",{lockfileVersion:3,packages:{"node_modules/x":{
    version:"1",link:true,resolved:"../different",license:"MIT"
  }}});
  const report = audit(1,"--strict");
  assert.equal(report.scanStatus,"PARTIAL");
  assert.equal(report.packages[0].license,"UNKNOWN");
});

test("pnpm store spelling follows actual filesystem lookups", t => {
  const { root, add, audit } = fixture(t);
  add("x","MIT");
  add("y","GPL-3.0-only","1","node_modules/.PNPM/y@1/node_modules/y");
  let visible = true;
  try { readFileSync(join(root,"node_modules/.pnpm/y@1/node_modules/y/package.json")); }
  catch (e) { assert.equal(e.code,"ENOENT"); visible = false; }
  assert.equal(audit(visible ? 1 : 0,"--strict").summary.total,visible ? 2 : 1);
});

test("evidence filenames and sanitized package paths cannot hide conflicts", t => {
  const { add, put, audit } = fixture(t);
  add("x","MIT");
  const suffix = process.platform === "win32" ? "\u2028" : "\n";
  put("node_modules/x/LICENSE."+suffix+"note","SPDX-License-Identifier: GPL-3.0-only");
  assert.ok(audit(2).errors.some(e => e.reason === "conflicting license evidence"));
  add("y","MIT","1","node_modules/y"+suffix);
  assert.ok(audit(2).errors.some(e => e.reason === "ambiguous package path"));
});

test("the pnpm hoisted directory follows filesystem case rules even beside a nested slot", t => {
  const { root, add, audit } = fixture(t);
  add("a","MIT");
  const store = "node_modules/.pnpm/";
  add("g","GPL-3.0-only","1",store + "Node_Modules/g");
  mkdirSync(join(root,store,"Node_Modules/node_modules"));
  let visible = true;
  try { readFileSync(join(root,store,"node_modules/g/package.json")); }
  catch (e) { assert.equal(e.code,"ENOENT"); visible = false; }
  if (!visible) {
    assert.equal(audit(0,"--strict").summary.total,1);
    add("g","GPL-3.0-only","1",store + "node_modules/g");
  }
  const report = audit(1,"--strict");
  assert.equal(report.packages.find(p => p.name === "g")?.status,"VIOLATION");
  assert.equal(report.scanStatus,visible ? "PARTIAL" : "COMPLETE");
});
