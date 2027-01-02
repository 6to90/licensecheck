import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../licensecheck.mjs",import.meta.url));
const tmp = mkdtempSync(join(realpathSync(tmpdir()),"lc-managers-"));
assert.ok(process.getuid?.() > 0, "Use an unprivileged POSIX account to test read denial");
try {
  for (const manager of ["npm","pnpm","yarn"]) {
    const root = join(tmp,manager);
    mkdirSync(root);
    const run = (cmd,...args) => execFileSync(cmd,args,{cwd:root,encoding:"utf8",timeout:60000});
    const version = run(manager,"--version").trim();
    const source = join(root,"src");
    mkdirSync(source);
    const manifest = JSON.stringify({name:"example-lib",version:"1.0.0",license:"MIT"});
    writeFileSync(join(source,"package.json"),manifest);
    const tar = run("npm","pack","./src","--silent","--offline","--ignore-scripts").trim();
    writeFileSync(join(root,"package.json"),JSON.stringify({
      name:"consumer",version:"1.0.0",private:true,dependencies:{"example-lib":"file:./"+tar}
    }));
    run(manager,"install","--ignore-scripts","--offline",...(manager === "npm" ? ["--no-audit","--no-fund"] : []));
    const entry = join(root,"node_modules/example-lib");
    const target = realpathSync(entry);
    assert.ok(target.startsWith(root + sep));
    const file = join(target,"package.json");
    function check(label, broken = false) {
      const r = spawnSync(process.execPath,[cli,root,"--ci"],{encoding:"utf8",timeout:10000});
      assert.equal(r.status,broken ? 2 : 0, r.stderr);
      const a = JSON.parse(r.stdout);
      if (broken) {
        assert.ok(a.errors.length && ["PARTIAL","FAILED"].includes(a.scanStatus));
        assert.equal(a.policyStatus,"INDETERMINATE");
      } else {
        assert.equal(a.scanStatus,"COMPLETE");
        assert.equal(a.policyStatus,"PASS");
        assert.equal(a.summary.total,1);
        assert.deepEqual(a.packages[0].direct,["dependencies"]);
      }
      if (label === "cycle") assert.ok(a.scope.duplicates > 0);
      console.log([manager,version,label,a.scanStatus,a.policyStatus,r.status,a.scope.duplicates].join("\t"));
    }
    check("installed");
    renameSync(entry,join(root,"missing"));
    check("missing",true);
    renameSync(join(root,"missing"),entry);
    writeFileSync(file,"{");
    check("corrupt",true);
    writeFileSync(file,manifest);
    chmodSync(file,0);
    try { check("denied",true); } finally { chmodSync(file,0o600); }
    mkdirSync(join(target,"node_modules"),{recursive:true});
    symlinkSync(target,join(target,"node_modules/self"));
    check("cycle");
  }
} finally {
  rmSync(tmp,{recursive:true,force:true});
}
