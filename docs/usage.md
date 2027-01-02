# CLI and policy guide

Run `licensecheck [dir] [options]` or `node licensecheck.mjs [dir] [options]`.
The default directory is the current directory. Use `--` before a path that
begins with a dash. Use each option once. Values can follow a space or `=`.

|Option|Behavior|
|---|---|
|--fail-on=strong|Default, fail risk group 2.|
|--fail-on=weak|Fail groups 1 and 2.|
|--fail-on=unknown|Fail groups 1, 2 and 3.|
|--strict|Promote policy warnings to violations, including explicit warnings.|
|--policy FILE|Read a selected regular JSON file relative to the caller. No automatic project policy discovery.|
|--report=json|Emit the complete schema 1 report.|
|--ci|Default to the complete JSON report. Explicit format flags take priority.|
|--json|Legacy array, omits scan status and errors.|
|--markdown|Markdown with fenced text and diagnostics.|
|--summary, --detail|Select totals or full evidence in human output. JSON always retains package data.|
|--no-color|Plain text is already the default.|
|-h, --help, -v, --version|Usage or package version.|

Choose one format. Text defaults to findings and composite expressions.
Reports go to stdout. Diagnostics go to stderr and also appear in the full
JSON report. A failed legacy array scan can leave stdout empty.

## Set a policy

For example, save this as `licenses.json` in a trusted tools directory.

```json
{
  "allow": ["MIT", "ISC", "Apache-2.0"],
  "deny": ["GPL-3.0-only"],
  "warn": ["MPL-2.0"],
  "unknown": "deny",
  "strict": false,
  "exceptions": [
    { "name": "@example/legacy", "version": "1.2.3", "license": "MPL-2.0" }
  ]
}
```

All keys are optional. Unknown keys, duplicate JSON keys, empty rule lists,
invalid expressions and overlapping normalized rules fail configuration.
Each list item is a single SPDX term, optionally with a modifier or exception.
Use `"unknown": "warn"` (default) or `"deny"` for unclassified terms.
There are no glob, semver range or implicit alias matches.

1. Evaluate each term. An exact rule wins. A base deny or warning also covers
   modified terms. A grant must match the full term, including + and WITH.
2. With an allow list, unmatched terms violate policy. Without it, apply the
   risk threshold and unknown behavior. Explicit rules override the threshold.
   Strict mode upgrades warnings before evaluating alternatives.
3. AND takes the most restrictive result. OR takes the least restrictive.
   Inspect all branch reasons before choosing a license. Risk numbers are
   display categories, independent of the policy result.
4. An exception requires an exact manifest name and normalized full expression.
   Omitting version covers all versions. It records the match and retains the
   original reasons and risk. It cannot repair an incomplete scan. Review
   package identity and provenance before approving an exception.

## CI

Use a reviewed, pinned CLI outside the target tree and provision dependencies
in a separate trusted step. A GitHub Actions step can run the following with
TRUSTED_CLI and POLICY set to absolute paths controlled by the workflow.

```yaml
- name: Audit installed dependencies
  run: node "$TRUSTED_CLI" --ci --strict --policy "$POLICY" -- "$GITHUB_WORKSPACE" > "$RUNNER_TEMP/licenses.json"
```

Preserve the command's exit status. Never use an empty artifact as evidence of
success. Keep reports private and review retention settings before sharing.

|Scan|Aggregate policy|Exit|
|---|---|---|
|COMPLETE|PASS or WARNING|0|
|COMPLETE|VIOLATION|1|
|PARTIAL or FAILED|INDETERMINATE|1 if a known violation exists, otherwise 2|

A partial report retains findings. A fatal signal, process timeout, OS memory kill,
broken pipe or bootstrap failure can prevent any report. Treat missing or malformed
output as failure. CI consumers should require the expected schema, COMPLETE,
an acceptable policy result and exit 0.

## Schema 1 and migration from 0.2.0

The full report includes `schemaVersion`, tool `version`, SPDX `dataVersion`,
`scanStatus`, `policyStatus`, `scope`, `policy`, `summary`, `packages` and `errors`.
The scope uses relative paths, detected manager files and duplicate visits.
A setup failure can have a null policy and minimal scope. Counts follow
[permissive, weak copyleft, strong copyleft or restricted, unknown].
Summary includes distinct primary expressions, totals and effective policy counts.
Errors include a relative path, reason and optional source. Each package includes
its canonical relative path, root dependency groups, evidence, policy status,
leaf reasons and optional exception in addition to name, version, license and risk.

The original directory argument, --fail-on options, symlink launcher, version,
help and JSON array remain. Package records have additive fields and canonical
license spelling. Unknown flags, broken metadata, invalid expressions and
out-of-root links now fail closed. Older permissive prefix matches can become
unknown or invalid. Prefer the full report over screen scraping or the array.
The legacy scan() export still returns only packages. Use inspect() to retain
errors and scope. Imports are internal interfaces and can throw on setup failure.

## Upgrade from RC.1 or RC.2

Use the directory dedicated to this CLI. Check that your existing package came
from 6to90/licensecheck. Keep its original tarball for rollback. The unscoped
registry package belongs to another project. Avoid bare registry installs and
updates. Install the [verified local archive](rc3/README.md) over the old version.

```sh
npm install --offline --ignore-scripts --no-audit --no-fund /path/to/licensecheck-2.0.0-rc.3.tgz
./node_modules/.bin/licensecheck --version
./node_modules/.bin/licensecheck --ci --strict -- /path/to/app
```

Use `./node_modules/.bin/licensecheck.cmd` on Windows. To roll back, repeat
the installation with the prior verified tarball. To remove the tool from
this dedicated directory, run `npm uninstall --offline --ignore-scripts --no-audit --no-fund licensecheck`.

Schema 1, CLI flags, exit codes and policy syntax are unchanged. The
human header now uses LICENSECHECK. New diagnostics can block a previously
passing scan. Review invalid root dependency specifications, unexpected
link entries at physical package paths, sanitized paths, evidence conflicts
and overlong normalized expressions. Recreate both comparison reports using
the same CLI and policy. Back up custom skill edits before installing into
a fresh project directory. The installer refuses to overwrite an existing skill.

On macOS, prefer a physical directory (`cd -P`, `pwd -P`) and a physical
tarball path. In our npm 11.20.0 trial, using the /var alias with --prefix
led to inconsistent lock paths and an invalid entry in npm ls. Run
`npm ls --all --offline` after installation. Investigate any invalid entry
before relying on the installation.
