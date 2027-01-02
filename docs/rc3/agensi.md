# LICENSECHECK Audit for Node.js

## Listing copy

**Review a dependency upgrade before you ship.** Give your agent a LICENSECHECK
report or a dependency inventory. Get a release recommendation with the package
paths, declared terms, policy decisions, exceptions and missing checks behind it.

### When to use it

- **Pull request review** — compare two compatible reports by installed path.
  See which licenses changed and which findings need a maintainer's decision.
- **Release review** — find gaps in the scan, separate warnings from blockers
  and review the evidence behind each exception.
- **CI setup** — draft a policy, choose a threshold and get a repeatable
  command that preserves failure codes.

### Example request

> Check these two reports before our next release. Show me the policy blockers,
> the evidence supporting each exception and any gaps that prevent sign-off.
> Suggest a fix plan. Leave the repository unchanged.

### Example finding

A package changes from MIT OR GPL-3.0-only to MIT AND GPL-3.0-only. The default
policy permits the MIT alternative in the first version and flags the second
version. If another dependency is missing, the report stays incomplete even
with this known finding. Resolve the dependency gap and rerun before sign-off.

### What you receive

One review skill and one optional Node.js comparison script. You can review
supplied evidence in chat. For automated comparison, use Node.js 18+ and two
complete LICENSECHECK schema 1 JSON reports with matching settings. For a fresh
audit, provide a trusted local LICENSECHECK 2 CLI and an installed project.
The free CLI is available from [6to90/licensecheck](https://github.com/6to90/licensecheck/tree/dev/licensecheck-2-rc3).

The workflow and script are MIT licensed and publicly available. The listing
offers convenient access to a guided review process. No seller account, seller
API, paid scanner or exclusive license is required. Your agent and marketplace
may have their own charges. Check the host's data handling before sharing reports.

### Limits

The agent cannot authenticate submitted reports or determine legal compliance.
An inventory alone leaves scan status unverified. Masked, incomplete or
incompatible reports block automated comparison. Fresh audits depend on the
installed tree. Yarn PnP and lockfile-only scans are unsupported. Changes,
uploads and purchases require approval.

## Internal submission notes

Keep these notes outside the buyer ZIP. Use the [verification record](skill.md)
to qualify support claims. Do not advertise live marketplace delivery, Cursor
execution or hosted provider accuracy. Test delivery in an eligible seller's
approved account before offering support for it. No platform action is authorized
by this draft. Recheck [eligibility](https://www.agensi.io/terms),
[allowed products](https://www.agensi.io/docs/what-you-can-sell) and
[packaging](https://www.agensi.io/docs/packaging) before submission.
