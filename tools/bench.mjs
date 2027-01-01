import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

if (process.env.LC_BENCH_CHILD) {
  let calls = 0;
  for (const key of ["opendirSync", "existsSync", "realpathSync", "readdirSync", "readFileSync", "openSync", "closeSync", "readSync", "statSync", "lstatSync", "fstatSync"]) {
    const original = fs[key];
    fs[key] = (...args) => { calls++; return original(...args); };
    if (original.native) fs[key].native = (...args) => { calls++; return original.native(...args); };
  }
  syncBuiltinESMExports();
  process.on("exit", () => console.error(JSON.stringify({ calls, rssKiB: process.resourceUsage().maxRSS })));
} else {
  const root = mkdtempSync(join(tmpdir(), "lc-bench-"));
  const scripts = process.argv.slice(2);
  if (!scripts.length) scripts.push(fileURLToPath(new URL("../licensecheck.mjs", import.meta.url)));
  const run = (count, arg, script) => {
    const start = performance.now();
    const result = spawnSync(process.execPath, ["--import", import.meta.url, script, arg],
      { encoding: "utf8", env: { ...process.env, LC_BENCH_CHILD: "1" } });
    const ms = performance.now() - start;
    assert.equal(result.status, 0, result.stderr);
    if (count) assert.match(result.stdout, new RegExp("\\b" + count + " packages\\b"));
    return {ms: +ms.toFixed(2), ...JSON.parse(result.stderr)};
  };
  const median = xs => [...xs].sort((a,b) => a-b)[Math.floor(xs.length/2)];
  function measure(count, arg) {
    const groups = scripts.map(script => {
      run(count,arg,script);
      return {script, samples:[]};
    });
    for (let i=0; i<7; i++) {
      for (const group of i%2 ? [...groups].reverse() : groups)
        group.samples.push(run(count,arg,group.script));
    }
    for (const {script,samples} of groups) {
      const ms = samples.map(s => s.ms);
      const medianMs = median(ms);
      const madMs = +median(ms.map(x => Math.abs(x-medianMs))).toFixed(2);
      const maxRssKiB = Math.max(...samples.map(s => s.rssKiB));
      const version = execFileSync(process.execPath,[script,"--version"],{encoding:"utf8"}).trim();
      console.log(JSON.stringify({version,count,medianMs,madMs,maxRssKiB,samples}));
    }
  }
  try {
    measure(0, "--version");
    let i = 0;
    for (const count of [100, 1000, 5000, 10000]) {
      while (i < count) {
        const name = "p" + i++;
        const dir = join(root, "node_modules", name);
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, "package.json"), JSON.stringify({ name, version: "1.0.0", license: "MIT" }));
      }
      measure(count, root);
    }
  } finally {
    rmSync(root, { recursive: true });
  }
}
