import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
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
  const run = (count, arg) => {
    const start = performance.now();
    const result = spawnSync(process.execPath, ["--import", import.meta.url, process.argv[2] || fileURLToPath(new URL("../licensecheck.mjs", import.meta.url)), arg],
      { encoding: "utf8", env: { ...process.env, LC_BENCH_CHILD: "1" } });
    const ms = performance.now() - start;
    assert.equal(result.status, 0, result.stderr);
    if (count) assert.match(result.stdout, new RegExp("\\b" + count + " packages\\b"));
    console.log({ count, ms: +ms.toFixed(2), usPerPackage: count ? Math.round(ms * 1000 / count) : null,
      ...JSON.parse(result.stderr) });
  };
  try {
    run(0, "--version");
    let i = 0;
    for (const count of [100, 1000, 5000, 10000]) {
      while (i < count) {
        const name = "p" + i++;
        const dir = join(root, "node_modules", name);
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, "package.json"), JSON.stringify({ name, version: "1.0.0", license: "MIT" }));
      }
      run(count, root);
    }
  } finally {
    rmSync(root, { recursive: true });
  }
}
