# Architecture and inspection limits

The executable parses arguments, loads an explicit policy and sets the exit code
after writing. No runtime downloads, persistent cache, worker pool or build step
are needed. The scanner reads data synchronously within one process.

## Inventory

lib/scan.mjs resolves directory targets under the canonical project root.
A sorted depth-first walk tracks visited node_modules directories separately from
package real paths. A physical directory contributes at most one package. Multiple
copies and versions remain distinct. Root aliases add dependency group labels to
the same record. The walker follows scopes, nested installations, .pnpm slots
and .pnpm/node_modules. Other dot entries are outside scope. Root dependency specifications must be strings. A missing required
root dependency is an error. Paths altered by sanitization block completion. Development, optional and peer entries are classified
when installed. An empty direct list can indicate a hoisted or transitive package.
No complete dependency graph or dependency version resolution is inferred.

Root package.json workspaces may be an array or a packages array, with literal
segments or single-segment stars. The scanner checks local node_modules there.
Workspace source manifests are audited as dependencies only when linked into
the inventory. Missing listed paths, unsupported patterns, pnpm-workspace.yaml
and Yarn PnP markers are errors. Projects without root node_modules fail setup.
External stores, virtual loaders, arbitrary nested projects and lockfile-only scans
are outside scope. No claim is made about uninstalled, vendored or bundled code.

lib/files.mjs checks regular files, size, open descriptor identity, read length,
mtime, UTF-8 and JSON object shape. Duplicate keys and excessive nesting fail.
See [security](../SECURITY.md) for residual races.

## Evidence

lib/evidence.mjs prefers the first parsed declaration from license, legacy licenses,
npm package-lock.json packages indexed by canonical path, then package-root
LICENSE, LICENCE or COPYING files. Arrays are alternatives. The lock index is
supplementary. Only npm lock versions 2 and 3 supply declarations. A mismatched
version or name invalidates the entry. A link placeholder at the physical target
cannot establish license terms. When a name is omitted, the installed
folder and optional scope identify it. Lockfile v1, yarn.lock and
pnpm-lock.yaml are presence signals only. A lock entry alone cannot add a package.

Only explicit standalone SPDX-License-Identifier lines in matching files are parsed.
NOTICE tags can reveal disagreement but cannot establish terms on their own.
Plain license prose, filenames and string similarity never establish identity.
Different normalized declarations produce a conflict, even if a human could
reconcile them. Review all evidence, including secondary terms. Automated policy
uses the primary expression. Missing fields, UNLICENSED, proprietary labels, Custom,
SEE LICENSE IN filenames, NONE and NOASSERTION require review. Unsupported or
malformed expressions make the scan incomplete. Declared terms can be false.

## Expression and policy invariants

lib/spdx.mjs parses [SPDX 2.3.1 Annex D](https://spdx.github.io/spdx-spec/v2.3.1/SPDX-license-expressions/).
Operators are uppercase. IDs and exception IDs resolve case-insensitively.
LicenseRef and DocumentRef strings retain case. The postfix + binds first,
then WITH on a simple term, AND, then OR. Each operator group folds associatively.
The parser consumes all tokens or throws. Normalization prints parentheses for
OR under AND and discards redundant grouping. This preserves precedence.
Exceptions are validated by identifier. Legal applicability and the effects
of a WITH exception need separate review. Deprecated identifiers remain distinct.
SPDX 3 additions outside this grammar are unsupported.

The risk table recognizes a conservative set of permissive IDs, selected
weak and strong copyleft families and some restrictive licenses such as CC-BY-NC.
Many valid IDs remain unclassified. A label is a triage category. An unknown
conjunction can have display risk 3 while still violating policy. lib/policy.mjs
evaluates the tree separately in PASS < WARNING < VIOLATION order. A leaf's
result follows [the documented rules](usage.md). Inductively max requires every
child to meet a threshold and min requires at least one. lib/report.mjs only
allows an aggregate PASS after complete enumeration without recorded errors.

## Resource model

Limits are 20,000 real packages, 250,000 enumerated entries, 64 nested installation
levels, 100 workspace patterns, 2,000 expansions per segment, 1,000 diagnostics
plus a limit marker, 128 MiB of budgeted file reads, and 32 Mi UTF-16 code units
of serialized package records. Files are limited to 1 MiB per manifest, 16 MiB
for the npm lock, 64 KiB for policy and 512 KiB per evidence file. At most 16
evidence files and eight tags per file are considered. JSON depth is 64.
Expressions are limited to 4,096 characters before and after normalization and 256 tokens. Legacy arrays
are limited to 64 alternatives. Exceeding a bound prevents successful completion.
These are work limits, not a guarantee on process memory or elapsed time.

For a fixed readable tree, sorted enumeration and deterministic policy resolution
give repeatable output without timestamps or absolute root names. Each recursive
step consumes input or a traversal budget. Visited sets prevent cyclic descent.
Completeness is conditional on the supported layout and a stable filesystem.
For D enumerated entries, B bytes processed, P packages and E policy exceptions,
the expected work is O(D log D + B + P E) for bounded path and term lengths,
plus OS path resolution and output. Memory includes active directory lists,
visited paths, the parsed lock index, package records, policy and rendered output.
These are engineering arguments and empirical checks, without a formal proof.
