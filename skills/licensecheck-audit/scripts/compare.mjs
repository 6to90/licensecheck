import { lstatSync, readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

function load(file) {
  const stat = lstatSync(file);
  if (!stat.isFile() || stat.size > 64 * 1024 * 1024) throw Error();
  const r = JSON.parse(readFileSync(file, "utf8"));
  if (r.schemaVersion !== 1 || r.scanStatus !== "COMPLETE" || !Array.isArray(r.errors) || r.errors.length ||
      !r.version || !r.dataVersion || r.scope.mode !== "installed" || !r.policy ||
      !Array.isArray(r.packages) || r.summary.total !== r.packages.length) throw Error();
  const entries = new Map();
  const counts = [0, 0, 0, 0], licenses = new Set();
  let warnings = 0, violations = 0;
  for (const p of r.packages) {
    if (!["PASS","WARNING","VIOLATION"].includes(p.status) || typeof p.path !== "string" || !p.path ||
        !p.name || !p.version || !p.license || !Array.isArray(p.reasons) || !Array.isArray(p.evidence) || entries.has(p.path)) throw Error();
    if (!Number.isInteger(p.risk) || p.risk < 0 || p.risk > 3 || typeof p.license !== "string") throw Error();
    counts[p.risk]++;
    licenses.add(p.license);
    entries.set(p.path, p);
    if (p.status === "WARNING") warnings++;
    if (p.status === "VIOLATION") violations++;
  }
  if (!isDeepStrictEqual(counts, r.summary.counts) || !isDeepStrictEqual([...licenses].sort(), r.summary.licenses) ||
      warnings !== r.summary.warnings || violations !== r.summary.violations ||
      r.policyStatus !== (violations ? "VIOLATION" : warnings ? "WARNING" : "PASS")) throw Error();
  return { entries, settings: { version:r.version, dataVersion:r.dataVersion, policy:r.policy, managers:r.scope.managers } };
}

let message = "Expected two complete, comparable schema 1 reports";
try {
  if (process.argv.length !== 4) throw Error();
  const [before, after] = process.argv.slice(2).map(load);
  for (const key of Object.keys(before.settings)) {
    if (!isDeepStrictEqual(before.settings[key], after.settings[key])) {
      message = "Incompatible reports, different " + key;
      throw Error();
    }
  }
  const changes = [];
  for (const path of new Set([...before.entries.keys(), ...after.entries.keys()])) {
    const a = before.entries.get(path), b = after.entries.get(path);
    if (!isDeepStrictEqual(a, b)) changes.push({ path, before: a ?? null, after: b ?? null });
  }
  console.log(JSON.stringify(changes));
} catch {
  console.error(message);
  process.exitCode = 2;
}
