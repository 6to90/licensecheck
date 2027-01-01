import { readFileSync } from "node:fs";
import { dataVersion } from "./spdx.mjs";
import { clean } from "./scan.mjs";

export const version = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
const labels = ["permissive", "weak copyleft", "STRONG COPYLEFT / restricted", "unknown"];

export function summarize({ packages, scope, errors }, policy, failed = false) {
  const counts = [0, 0, 0, 0];
  const licenses = new Set();
  let violations = 0, warnings = 0;
  for (const p of packages) {
    counts[p.risk]++;
    licenses.add(p.license);
    if (p.status === "VIOLATION") violations++;
    if (p.status === "WARNING") warnings++;
  }
  const scanStatus = failed || (errors.length && !packages.length) ? "FAILED" : errors.length ? "PARTIAL" : "COMPLETE";
  const policyStatus = scanStatus !== "COMPLETE" ? "INDETERMINATE" : violations ? "VIOLATION" : warnings ? "WARNING" : "PASS";
  return { schemaVersion: 1, version, dataVersion, scanStatus, policyStatus, scope, policy,
    summary: { total: packages.length, counts, licenses: [...licenses].sort(), violations, warnings },
    errors, packages };
}

export function render(report, options) {
  const { packages, errors, summary, scope } = report;
  if (options.json) return clean(JSON.stringify(packages));
  if (options.report === "json") return clean(JSON.stringify(report));
  const md = options.markdown;
  const lines = [
    "licensecheck " + version + " · SPDX " + dataVersion + " · " + report.scanStatus + " / " + report.policyStatus,
    summary.total + " packages · " + labels.map((label, i) => summary.counts[i] + " " + label).join(", "),
    summary.violations + " violations · " + summary.warnings + " warnings · " + errors.length + " scan errors",
    "Scope " + JSON.stringify(scope), "Policy " + JSON.stringify(report.policy),
  ];
  if (!options.summary) {
    for (const p of packages) {
      if (!md && !options.detail && !p.risk && p.status === "PASS" && !p.exception && p.reasons.length === 1) continue;
      lines.push("[" + p.status + " / " + labels[p.risk] + "] " + p.name + "@" + p.version + "  " + p.license + "  " + p.path);
      lines.push("  " + p.reasons.map(r => r.value + " " + r.status + " (" + r.reason + ")").join(", "));
      if (p.exception) lines.push("  Exception " + JSON.stringify(p.exception));
      if (md || options.detail) lines.push("  Evidence " + JSON.stringify(p.evidence));
    }
  }
  if (md) for (const e of errors) lines.push("Error " + JSON.stringify(e));
  const body = lines.map(clean).join("\n");
  return md ? "# License audit\n\n~~~text\n" + body.replaceAll("~", "\\u007e") + "\n~~~" : body;
}
