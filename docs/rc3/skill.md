# LICENSECHECK Audit validation

This candidate supports a local trial. **Hold commercial launch.** No live
Agensi delivery, listing approval or paid model session was tested.

## Client observations

Local tests ran on macOS 26.5.2 arm64. The installer copied SKILL.md and the
comparison script into fresh project folders. Run `node validation/clients.mjs`
with the first two clients on PATH. The [fixture](../../validation/clients.mjs)
replaces model responses on loopback. It checks for skill content, requests a
real audit and compares the full JSON line in the matching tool result against a direct CLI run.

|Client|Result|Boundary|
|---|---|---|
|Codex CLI 0.180.0|Loaded and matched all three reports, client exit 0|Fixed response fixture|
|Claude Code 2.1.322|Loaded and matched all three reports, client exit 0|Fixed response fixture|
|Cursor Agent 2026.11.05-86047df|Installed. Isolated read-only request returned authentication required, exit 1|No login, loading and inference unverified|
|Cursor IDE|Unavailable|Unverified|

The fixture uses example@1.0.0 in a separate project per case and client.
Both clients returned the expected report in all six sessions.

|License|Scan|Policy|CLI exit|
|---|---|---|---|
|MIT OR GPL-3.0-only|COMPLETE|PASS|0|
|MIT AND GPL-3.0-only|COMPLETE|VIOLATION|1|
|MIT WITH bogus|PARTIAL|INDETERMINATE|2|

Codex reports the numeric exit. Claude reports a success flag on exit 0
and includes the numeric code on failure. Client exit 0 records successful
tool transport. The responses that request the tool are scripted. No provider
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
runs. A second independent session read the extracted candidate ZIP
and two complete synthetic reports without the expected decision. It used
the bundled script, found the sole parser change from MIT OR GPL-3.0-only
to MIT AND GPL-3.0-only and retained the unchanged helper LicenseRef-Vendor
warning. It correctly distinguished comparison exit 0 from the new violation,
withheld sign-off and marked original scan provenance unverified. These
scenarios do not measure accuracy across models.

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
