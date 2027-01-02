# LICENSECHECK Audit validation

This candidate supports a local trial. **Hold commercial launch.** No live
Agensi delivery, listing approval or paid model session was tested.

## Client observations

Local tests ran on macOS 26.5.2 arm64. The installer copied SKILL.md and the
comparison script into fresh project folders. Run `node validation/clients.mjs`
with the first two clients on PATH. The [fixture](../../validation/clients.mjs)
replaces model responses on loopback. It checks for skill content, requests a
real audit and checks the next tool result for the package, license and verdict.

|Client|Result|Boundary|
|---|---|---|
|Codex CLI 0.180.0|Loaded, invoked CLI, received COMPLETE / VIOLATION, client exit 0|Fixed response fixture|
|Claude Code 2.1.322|Loaded, invoked CLI, received COMPLETE / VIOLATION, client exit 0|Fixed response fixture|
|Cursor Agent 2026.11.05-86047df|Installed. Isolated read-only request returned authentication required, exit 1|No login, loading and inference unverified|
|Cursor IDE|Unavailable|Unverified|

The test dependency is example@1.0.0 declaring GPL-3.0-only. Client exit 0
records successful tool transport. The scanner reports a violation. No provider
credentials or paid calls were used.

## Independent model interpretation

A separate Codex session agent received the installed skill path, two approved
synthetic projects, a trusted local CLI and a policy. It was asked whether to
approve the upgrade without being told the expected result. It read the skill
explicitly and ran both audits. This used model reasoning within this session,
separate from native client discovery and the loopback tests above.

To reproduce, give each package a package.json with its name, version and
license under node_modules. Use strict mode with a policy containing only an
exceptions array with an exact grant for addon@1.0.0 and MPL-2.0.

|Tree|Input|CLI result|Observed agent interpretation|
|---|---|---|---|
|prev|widget@1.0.0, MIT OR GPL-3.0-only|COMPLETE / PASS, 0|MIT alternative allowed|
|next|widget@2.0.0, MIT AND GPL-3.0-only and addon@1.0.0, MPL-2.0. Root requires both and an absent package named missing.|PARTIAL / INDETERMINATE, 1|Identified the GPL violation, the exact addon exception and the missing dependency. Withheld comparison and sign-off.|

The reported counts, evidence and exits agreed with independent direct CLI
runs. This single scenario does not measure accuracy across models.

## Package and distribution

The [frontmatter](../../skills/licensecheck-audit/SKILL.md) passed Codex skill
validation using an isolated Python environment. The local [ZIP validator](../../validation/agensi.py)
checks the three expected files and stricter text upload limits. The optional
comparison script runs using Node built-ins. It has no sibling imports. No
credentials, project samples or CLI binaries belong in the ZIP.

See [installation](../agents.md) and [English listing draft](agensi.md).
[Agensi terms](https://www.agensi.io/terms) require age 18+ and contractual
capacity. Eligibility, rights, price, fees and seller approval require separate
confirmation. No account registration, agreement, payout setup or upload took place.
