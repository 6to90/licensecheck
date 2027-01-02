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

const help = `LICENSECHECK ${version}
Audit an installed node_modules tree offline. Defaults to the current project.

Usage  licensecheck [dir] [options]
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
Examples
  licensecheck . --detail
  licensecheck --strict --ci -- ./app
  licensecheck --policy licenses.json --markdown ./app

Exit 0 complete pass/warning, 1 known violation, 2 other incomplete scan or error.
Use --ci for automation. Only COMPLETE covers the supported installed scope.`;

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
    message = "cannot read policy JSON (check file permissions, duplicate keys and the 64 KiB limit)";
    const config = values.policy === undefined ? {} : json(read(values.policy, 65536));
    message = "invalid policy or threshold (check SPDX rules and --fail-on=strong|weak|unknown)";
    const engine = compile(config, values["fail-on"], values.strict);
    message = "cannot scan project (check the directory and read permissions)";
    report = summarize(inspect(positionals[0] ?? ".", engine), engine.policy);
  } catch (error) {
    if (error.message === "no node_modules")
      message = "no node_modules found (select an installed project, lockfiles alone are unsupported)";
    report = summarize({ packages: [], scope: { mode: "installed", root: "." }, errors: [{ path: ".", reason: message }] }, null, true);
  }
  process.exitCode = report.summary.violations ? 1 : report.scanStatus === "COMPLETE" ? 0 : 2;
  for (const error of report.errors) console.error(clean(JSON.stringify(error)));
  if (!options.json || report.scanStatus !== "FAILED") console.log(render(report, options));
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
