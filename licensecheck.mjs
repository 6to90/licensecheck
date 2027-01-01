#!/usr/bin/env node
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { inspect, clean } from "./lib/scan.mjs";
import { json, read } from "./lib/files.mjs";
import { compile } from "./lib/policy.mjs";
import { summarize, render, version } from "./lib/report.mjs";

export { exprRisk, riskOf } from "./lib/spdx.mjs";
export { licenseOf } from "./lib/evidence.mjs";
export { inspect, scan } from "./lib/scan.mjs";

const help = `licensecheck [dir] [options]
Audit installed node_modules. Defaults to the current project.
  --fail-on=strong|weak|unknown  Fail on strong (default), add weak, or both plus unknown
  --strict                       Treat policy warnings as violations
  --policy FILE                  Read an explicit JSON policy
  --ci                           Use the complete JSON report by default
  --report=json                  Versioned audit report
  --json                         Legacy package array
  --markdown                     Shareable audit report
  --summary | --detail           Adjust text output
  --no-color                     Plain output (default)
  -h, --help                     Show usage
  -v, --version                  Show version
Exit 0 complete pass/warning, 1 known violation, 2 other incomplete scan or error.`;

function main(args) {
  let options = { report: args.includes("--report=json") || args.includes("--ci") ? "json" : undefined };
  let message = "invalid arguments (see --help)";
  let report;
  try {
    const values = Object.create(null), positionals = [];
    for (let i = 0; i < args.length; i++) {
      let arg = args[i];
      if (arg === "--") { positionals.push(...args.slice(i + 1)); break; }
      if (!arg.startsWith("-")) { positionals.push(arg); continue; }
      if (arg === "-h") arg = "--help";
      if (arg === "-v") arg = "--version";
      const match = /^--([a-z-]+)(?:=(.*))?$/.exec(arg);
      if (!match || Object.hasOwn(values, match[1])) throw Error();
      const [, key, inline] = match;
      if (["fail-on", "policy", "report"].includes(key)) {
        const value = inline ?? args[++i];
        if (!value || (inline === undefined && value.startsWith("-"))) throw Error();
        values[key] = value;
      } else {
        if (inline !== undefined || !["help","version","strict","ci","json","markdown","summary","detail","no-color"].includes(key)) throw Error();
        values[key] = true;
      }
    }
    if (positionals.length > 1 || (values.report && values.report !== "json") ||
      [values.json, values.report, values.markdown].filter(Boolean).length > 1 ||
      (values.summary && values.detail)) throw Error();
    options = values;
    if (values.help || values.version) return console.log(values.help ? help : version);
    if (values.ci && !values.json && !values.markdown) options.report = "json";
    message = "invalid policy, unreadable policy file or invalid --fail-on";
    const config = values.policy === undefined ? {} : json(read(values.policy, 65536));
    const engine = compile(config, values["fail-on"], values.strict);
    message = "cannot scan project (check node_modules, permissions and installation layout)";
    report = summarize(inspect(positionals[0] ?? ".", engine), engine.policy);
  } catch {
    report = summarize({ packages: [], scope: { mode: "installed", root: "." }, errors: [{ path: ".", reason: message }] }, null, true);
  }
  process.exitCode = report.summary.violations ? 1 : report.scanStatus === "COMPLETE" ? 0 : 2;
  for (const error of report.errors) console.error(clean(JSON.stringify(error)));
  if (!options.json || report.scanStatus !== "FAILED") console.log(render(report, options));
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
