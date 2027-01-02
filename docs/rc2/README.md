# LICENSECHECK 2.0.0-rc.2 validation

**Conditional go for evaluation on supported installed trees.** No known open
P0/P1 defect from this review remains. This is a bounded assessment. Public
release, hosted agent quality and marketplace acceptance are separate decisions.
The [RC.1 source](https://github.com/6to90/licensecheck/tree/74aa15f278309429c55c45c88ad0fc651b8fb0bd)
and [original verification record](../verification.md) remain available.

## Evidence and reproduction

|Check|Verification|
|---|---|
|Public projects|[Method, caveats and reproduction](method.md) and [41 release rows](corpus.md). 314 installed instances agreed with npm's inventory. 33 exact upstream ID matches, six unresolved and two requiring review.|
|Manager faults|[Results](managers.tsv) include nine rejected scans and three terminating cycles on npm, pnpm and Yarn Classic.|
|Performance|[Three batches, medians, MAD and peak RSS](performance.md). Synthetic fixtures only.|
|Agent workflow|[Local installation and client transport](clients.md). Cursor runtime and paid services unverified.|
|Distribution|Run npm test for a script-free offline tarball install, zero-child dependency tree and command checks. [Skill ZIP checks](../agents.md) run separately.|
|Operating systems|[First seven-job run](https://github.com/6to90/licensecheck/actions/runs/53147135297) and [skill contract run](https://github.com/6to90/licensecheck/actions/runs/53148175285) passed. The matrix covers Ubuntu Node 18/20/22/24/26 and Windows and macOS Node 24. [Engine run](https://github.com/6to90/licensecheck/actions/runs/53148329092) and [branch history](https://github.com/6to90/licensecheck/actions/workflows/ci.yml?query=branch%3Adev%2Flicensecheck-2-rc2) show per-commit results.|

Local commands from the reviewed checkout on macOS 26.5.2 arm64 with Node 26.13.0
and npm 11.20.0:

```sh
npm test
node --experimental-test-coverage --test test/spdx.test.mjs
node validation/corpus/check.mjs
node validation/managers.mjs
node validation/clients.mjs
```

The first command runs 26 tests including the legacy assertion file as one test.
The other commands are separate evidence, not added to that count. The corpus
requires network access for npm downloads on a cold cache. The manager script
requires real npm, pnpm and Yarn Classic binaries. Client validation requires
both installed CLIs. See the linked reports for isolation and limitations.

## Defensive review

An independent agent used an offline git archive of 74aa15f, a fresh temporary
directory and local synthetic inputs. The review covered the scanner and the
release skill. It confirmed the following failures. Regression tests preserve
the expectations. No assessment against external systems was performed.

|Severity and RC.1 location|Reproduction, cause and impact|Resolution and regression|
|---|---|---|
|P1 lib/scan.mjs 89|On a case-insensitive volume, put a restricted package under x/Node_Modules. Node resolved it, but literal string matching missed it and strict returned 0.|Check the actual lowercase lookup after finding a candidate. The nested discovery test expects violation 1 only where the filesystem resolves it.|
|P1 lib/evidence.mjs 47–50|An unclassified package received a strict pass from an unrelated same-version lock entry with MIT. Only the version was checked.|Reject divergent names and versions before consuming declarations. Test explicit mismatches and correct npm aliases.|
|P1 lib/scan.mjs 155–161|A v1 or unsupported lock carrying a packages map supplied MIT as the only evidence and caused strict exit 0.|Ignore v1 entries. Accept v2/v3 indexes only. Tests cover invalid numeric and string versions and strict unknown behavior.|
|P2 skills/licensecheck-audit/scripts/compare.mjs 7–24|Duplicate PARTIAL then COMPLETE statuses or missing required fields produced an empty successful comparison. Parsing kept the last key and checks were incomplete.|Require CLI JSON round-tripping and validate scope, policy and finding fields. Negative tests require exit 2 even for two identical invalid inputs.|

A follow-up self-review reproduced an additional P1 variant after the first fix.
An unnamed lock entry at node_modules/x could supply MIT to a manifest named y.
Commit e79844a checks the inferred scoped or unscoped path identity. The new test
failed before the fix, accepts an explicit alias and rejects the mismatch afterward.
The public corpus and manager fault checks produced identical output on rerun.

## Logical checks and residual risk

The parser and policy modules each recorded 100% line, function and branch
coverage in the focused local run. The finite oracle uses four terms, six policy
profiles, two strict settings, three expression shapes and 64 ordered triples.
Each expression is also re-evaluated after normalization. Seed 6302 exercises
500 generated trees. Boundary checks include malformed exceptions, missing
operands, non-ASCII input, nesting, truncation and token limits. Coverage is
evidence of execution, not proof over every input.

No public rollout was attempted. Known limits include untrusted metadata,
additional terms in bundled code, mutable filesystems, unsupported loaders
and workspace layouts, and the inability to authenticate arbitrary supplied
reports. See [security](../../SECURITY.md) and [scope](../architecture.md).

## RC.2 follow-up

The [original RC.2 run](https://github.com/6to90/licensecheck/actions/runs/53148559503)
passed on all seven targets. An earlier [intermediate run](https://github.com/6to90/licensecheck/actions/runs/53147552077/attempts/1)
lost its hosted macOS job before any test steps ran. The runner reported
capacity constraints on arm64. We requested a retry. To cover another CPU
architecture and reduce reliance on that queue, the matrix now uses the
standard macOS 15 Intel runner with Node 24. Local repeats use Apple Silicon.
See [the branch history](https://github.com/6to90/licensecheck/actions/workflows/ci.yml?query=branch%3Adev%2Flicensecheck-2-rc2)
for the status of each independent run.

The repeated local run matched all 41 upstream snapshots, the installed
corpus table and all 15 manager observations. The pinned README command
ran successfully on a fresh MIT fixture. The local client tests repeated the
known violation in Claude Code and Codex. The isolated Cursor Agent stopped
at authentication. The [second independent review](clients.md) documents
the report comparison fixes and optimized-Python archive validation failure.

The [seven jobs at 14bd524](https://github.com/6to90/licensecheck/actions/runs/53162734493)
passed, including macOS Intel and the Windows command shim. Two earlier runs
([8c11620 retry](https://github.com/6to90/licensecheck/actions/runs/53147552077/attempts/2)
and [95ecba7](https://github.com/6to90/licensecheck/actions/runs/53162402355))
failed when GitHub could not assign an Arm Mac runner. Neither cancelled job
executed a step. A [subsequent offline retest](clients.md#compound-result-retest)
identified and corrected an additional comparison issue with compound terms.
