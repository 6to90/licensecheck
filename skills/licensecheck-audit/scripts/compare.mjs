import { lstatSync, readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

const text = x => typeof x === "string" && x.length > 0;
const states = ["PASS","WARNING","VIOLATION"];

// The standalone skill has no SPDX database. Fold the CLI's ordered leaf
// decisions without inferring any new license or policy classification.
function reportedOutcome({license, reasons}) {
  if (license.length > 8192) throw Error();
  const unknown = /^(UNLICENSED|UNKNOWN|PROPRIETARY|CUSTOM|NONE|NOASSERTION|SEE LICENSE IN [\w.-]+)$/i;
  const tokens = unknown.test(license) ? ["UNKNOWN"] : license.match(/[()]|[^\s()]+/g) ?? [];
  if (tokens.length > 256) throw Error();
  let pos = 0, leaf = 0;
  function group(op, next, combine) {
    let score = next();
    while (tokens[pos] === op) {
      pos++;
      score = combine(score, next());
    }
    return score;
  }
  const or = () => group("OR", and, Math.min);
  const and = () => group("AND", atom, Math.max);
  function atom() {
    let value = tokens[pos++];
    if (value === "(") {
      const score = or();
      if (tokens[pos++] !== ")") throw Error();
      return score;
    }
    if (!value || [")","AND","OR","WITH"].includes(value)) throw Error();
    if (tokens[pos] === "WITH") {
      pos++;
      const exception = tokens[pos++];
      if (!exception || !/^[\w.-]+$/.test(exception)) throw Error();
      value += " WITH " + exception;
    }
    const reason = reasons[leaf++];
    if (reason?.value !== value) throw Error();
    return states.indexOf(reason.status);
  }
  const result = or();
  if (pos !== tokens.length || leaf !== reasons.length) throw Error();
  return states[result];
}

function load(file) {
  const stat = lstatSync(file);
  if (!stat.isFile() || stat.size > 64 * 1024 * 1024) throw Error();
  const raw = new TextDecoder("utf8", {fatal:true}).decode(readFileSync(file));
  if (raw.includes("[redacted]")) {
    message = "Redacted reports cannot establish whether dependencies or terms changed";
    throw Error();
  }
  const r = JSON.parse(raw);
  // Accept CLI serialization with optional formatting. Duplicate JSON keys cannot round-trip.
  if (JSON.stringify(r) !== raw.replace(/"(?:[^"\\]|\\.)*"|\s+/g, token => token[0] === '"' ? token : "")) throw Error();
  if (r.schemaVersion !== 1 || r.scanStatus !== "COMPLETE" || !Array.isArray(r.errors) || r.errors.length ||
      !text(r.version) || !text(r.dataVersion) || r.scope.mode !== "installed" || r.scope.root !== "." ||
      !Array.isArray(r.scope.managers) || !r.scope.managers.every(text) ||
      !Number.isSafeInteger(r.scope.duplicates) || r.scope.duplicates < 0 ||
      !["strong","weak","unknown"].includes(r.policy.failOn) || typeof r.policy.strict !== "boolean" ||
      !["warn","deny"].includes(r.policy.unknown) ||
      !Array.isArray(r.packages) || r.summary.total !== r.packages.length) throw Error();
  const entries = new Map();
  const counts = [0, 0, 0, 0], licenses = new Set();
  let warnings = 0, violations = 0;
  for (const p of r.packages) {
    if (!states.includes(p.status) || ![p.path,p.name,p.version,p.license].every(text) || entries.has(p.path) ||
        !Array.isArray(p.direct) || !p.direct.every(text) || !Array.isArray(p.reasons) || !p.reasons.length ||
        !p.reasons.every(x => text(x.value) && text(x.reason) && states.includes(x.status)) ||
        !Array.isArray(p.evidence) || !p.evidence.every(x => text(x.source) && !x.invalid)) throw Error();
    if (!Number.isInteger(p.risk) || p.risk < 0 || p.risk > 3 || typeof p.license !== "string") throw Error();
    counts[p.risk]++;
    licenses.add(p.license);
    const outcome = reportedOutcome(p);
    if (p.exception !== undefined) {
      const e = p.exception;
      if (p.status !== "PASS" || e.name !== p.name || e.license !== p.license ||
          (e.version !== undefined && e.version !== p.version) ||
          !r.policy.exceptions?.some(rule => isDeepStrictEqual(rule,e))) throw Error();
    } else if (p.status !== outcome) throw Error();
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
