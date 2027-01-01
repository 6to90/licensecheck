# Audit of 6df752f (0.2.0)

VERIFIED on macOS 26.5.2 arm64, 8 GiB, Node 26.13.0 and npm 11.20.0.
Clean main matched origin/main. GitHub listed v0.2.0. The MIT package had one
executable, no build, runtime dependencies or release workflow. The original
assert suite passed. CI used Ubuntu and Node 18/20/22. No model identifier in
the repository establishes the requested Astra designation.

## Reproduced on the baseline

Locations refer to licensecheck.mjs unless specified. For CLI cases create a temporary
root with node_modules and run the original executable against it.

|Severity and lines|Input and actual result|Expected, cause and impact|Repair and regression check|
|---|---|---|---|
|P0 72–115|Link a package to a sibling outside the root. JSON includes its metadata.|Reject external reads. Real paths only deduplicated, exposing unrelated data.|Bound canonical paths, check files and directories, test external links.|
|P0 88–120, 161|One empty package directory and one malformed manifest. Default exit 0, first missing.|An incomplete CI scan must fail. Existence checks and catch blocks erased failures.|Record errors independently of policy, assert partial and nonzero.|
|P1 10–19|riskOf("MIT-XCustom") gives 0.|An unlisted suffix matched permissive rules, misleading reviewers.|Validate against the pinned list, test unknown suffix.|
|P1 21–62|MIT WITH bogus and MIT OR OR both give 0.|Reject invalid syntax. The parser skipped exceptions and treated operators as atoms.|Validate every token, test malformed cases.|
|P1 39–40, 132|GPL-3.0 AND LicenseRef-local gives risk 3, outside default failure predicate.|Conjunction must retain the GPL violation. Unknown numerically masked it.|Evaluate policy per leaf, exhaust pairs.|
|P1 144–150|--stirct ignored and --fail-on=constructor accepted.|Reject typos and inherited keys. Loose argument lookup undermines CI.|Validate options against explicit choices and test exit 2.|
|P3 README and Korean translation, Limits|Read claims of flattened parentheses and compare parser tests.|Recursive grouping already worked. Stale usage guidance misleads users.|Replace both guides and check examples.|

## Inspection findings and limits

INFERRED from inspection, without reproducing resource exhaustion or output loss:
unbounded reads and recursion (22, 48, 99, 115) risk resource failure, and immediate exit
after writing (151–161) risks truncated piped JSON. Bound inputs and use exitCode,
then verify boundary cases and a large piped report. The original test file covered
basic risk, grouping, symlink launch and flags but lacked these adversarial cases.
package.json's one-file allowlist must follow module extraction. SECURITY and
CONTRIBUTING described the old read scope and layout. The historical demo SVG
shows old output. No changes needed to LICENSE or the node_modules ignore rule.

## Adversarial review of 95707a9

|Severity and location|Reproduction and impact|Expected and repair|Verification|
|---|---|---|---|
|P1 lib/policy.mjs 41|Allow MIT only, evaluate MIT+ or MIT WITH LLVM-exception. Base lookup granted both.|Require explicit grants for modified terms. Preserve inherited restrictions.|Exact grant regression in test/spdx.test.mjs.|
|P1 lib/evidence.mjs 37 and lib/scan.mjs 80|Break package.json and supply a NOTICE SPDX tag for MIT. The scan failed closed but the summary counted a permissive package.|Keep unreadable manifests unknown. NOTICE alone cannot establish package terms.|Evidence and count regression in test/audit.test.mjs.|
|P2 lib/scan.mjs 170|Scan npm's installed directory. Four missing workspaces produced identical errors at the root.|Retain safe pattern names as sources.|Retry the real scan and check the missing workspace fixture.|
|P2 lib/scan.mjs 7 and lib/report.mjs 27|Inspection showed arbitrary token-like package names could flow into reports. No actual credential exposure was tested.|Mask common shapes and reject suspect identities.|Synthetic token test across four output modes.|

The independent agent pass covered the skill only. It withheld approval for
incomparable npm and pnpm reports and made no edits. Its feedback prompted
checks for risk counts, license summaries and setting-specific diagnostics.
The engine review was a self-review plus an independent parser differential test.
