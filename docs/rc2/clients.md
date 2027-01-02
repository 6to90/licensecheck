# Agent client verification

VERIFIED locally on macOS with three fresh project directories. The project
installer copied both files for each host. Regression tests check byte equality,
refusal to overwrite local edits and rejection of symlinked installation parents.

|Client|Installed|Skill loaded|Real CLI call and return|
|---|---|---|---|
|Claude Code 2.1.322|.claude/skills|Yes|Yes, local protocol fixture|
|Codex CLI 0.180.0|.agents/skills|Yes|Yes, local protocol fixture|
|Cursor Agent 2026.11.05-86047df|.cursor/skills|Unverified|Unverified|
|Cursor IDE|Unavailable|Unverified|Unverified|

Run `node validation/clients.mjs` on a POSIX host with both tested CLIs on PATH.
It creates temporary homes and projects, redirects the clients' model endpoints
to an HTTP fixture on loopback and runs actual skill invocations. It supplies
no real API key or account credentials. The fixture issues one fixed read-only
node command only after receiving the installed skill body. It checks the
subsequent tool result for the package, GPL declaration and COMPLETE / VIOLATION.
Both clients exited 0 after receiving that tool result. The audit itself returns
1 as intended. An earlier MIT fixture exercised the pass case. These tests
verify local loading and command transport. They provide no evidence about
hosted model interpretation, independent model decisions or provider billing.

The first exploratory requests failed to execute the audit. Codex advertised
exec_command instead of shell_command. Claude's minimal bare invocation
omitted the project skill. The checked-in fixture uses the observed tool and
project settings. Client versions can change these protocols. The isolated
Cursor Agent invocation requested authentication before it could run. No
paid or authenticated inference was used. The desktop IDE was unavailable.

## Agensi

[Official packaging rules](https://www.agensi.io/docs/packaging) were checked
against one named SKILL.md with a description, one comparison script and the
MIT license. [The validator](../../validation/agensi.py) restricts the ZIP to
the exact known paths, checks UTF-8, file equality, symlinks, duplicate entries,
CRC, uncompressed size and the stricter 100-entry and 5 MB upload bounds.
See [build commands](../agents.md). This is local validation. No seller
registration, platform scan, upload, payment or publication was performed.

A negative control at 40261eb found that Python optimization removed the
validator's assertions and an empty ZIP incorrectly passed. The validator now
refuses optimized execution. Ubuntu CI checks a real candidate archive and
requires rejection of an incomplete ZIP under both normal and optimized Python.

## Second independent review

An independent agent exercised an isolated archive of 40261eb with local
synthetic manifests. MIT passed. GPL, unknown under strict policy and an AND
requiring GPL returned 1. Missing dependencies and conflicting evidence returned
2. The following P2 comparison defects were reproduced and corrected.

- Two distinct LicenseRef values with credential-shaped suffixes under the same
  MIT alternative produced identical masked reports. Comparing the pair had
  returned an empty change set. The comparison now exits 2 on any redaction
  marker. It never attempts to reveal the original data.
- A supplied report with a single GPL denial had its aggregate and package
  statuses changed to PASS. It compared successfully to itself. A package
  outcome must now appear among its leaf decisions unless a recorded policy
  exception matches its identity and license. A valid exception still passes.

The offline package test exercises both regressions. These are consistency
checks. Neither the comparison nor a supplied report authenticates the data
or establishes that a publisher's license declaration is true.

## Compound result retest

Independent offline retesting of 14bd524 confirmed both fixes above and exposed
a further P2 in the same comparison check. Start with a real MIT AND GPL-3.0-only
report, set the package and overall policy status to PASS and zero the violation
count. The CLI had correctly returned 1. Comparing the altered report with itself
returned an empty list and exit 0 because MIT alone supplied a matching PASS.

The standalone comparison now matches reasons in order and combines their
statuses using grouping, AND precedence and OR alternatives before checking the
reported result. A recorded, matching exception can still override that result.
The offline package regression failed before the change and passed afterward
with exit 2 for the altered report. Controls include a nested WITH expression,
an OR alternative, an unclassified label and surplus reasons. The public corpus
check also accepted the unchanged 314-instance CLI report, including its violation.
These checks cannot detect consistent fabrication of the underlying reasons.
