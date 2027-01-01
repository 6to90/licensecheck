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
