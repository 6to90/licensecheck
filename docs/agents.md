# Agent review and distribution

The standalone CLI has no dependency on agents or marketplaces. The optional
[review workflow](../skills/licensecheck-audit/SKILL.md) adds a release checklist,
evidence review, comparison script, policy guidance and remediation planning.
It can review supplied reports without installing the CLI. It is distributed
under this repository's MIT license. Paid packaging does not grant exclusivity.

## Use in a project

From a reviewed checkout, run one command for your client. The project directory
must already exist. The installer writes only the two skill files under the
selected project and refuses to overwrite an existing skill. To update, review
the diff and keep your existing installation backed up separately.

```sh
node tools/install-skill.mjs codex /path/to/app
node tools/install-skill.mjs claude /path/to/app
node tools/install-skill.mjs cursor /path/to/app
```

Start a new session in the target project. Invoke `$licensecheck-audit` in
Codex or `/licensecheck-audit` in Claude Code. Pick a single location per
host to avoid duplicate discovery. See [RC.3 client tests](rc3/skill.md) and the [listing draft](rc3/agensi.md).

|Client|Project parent directory|Documentation|
|---|---|---|
|Claude Code|.claude/skills/|[Skills](https://code.claude.com/docs/en/skills)|
|Codex|.agents/skills/|[Build skills](https://developers.openai.com/codex/skills/)|
|Cursor|.cursor/skills/|[Skills](https://cursor.com/docs/skills) (redirects to [Agents Window](https://docs.grok.com/build/agents-window/skills), verify the installed client)|

Ask the agent to review an approved local report, or supply absolute paths to a trusted CLI,
project and optional policy. Example request: “Run a strict pre-release audit. Show evidence
for each exception and unknown, then propose replacements without changing files.”
An agent needs permission to run local processes to scan. A chat-only client can review
reports. Check provider data retention and permissions before sharing package inventories.

For manual comparison use
`node skills/licensecheck-audit/scripts/compare.mjs before.json after.json`.
It reads two local regular files up to 64 MiB each. Exit 0 means a comparison ran,
including when changes or violations exist. Exit 2 rejects missing, incomplete or
incomparable input. Check provenance separately. It cannot authenticate a supplied report.
Supply original CLI JSON, optionally pretty-printed. The comparison rejects
noncanonical escape or number encodings and conflicting duplicate keys.
It also rejects reports containing the literal `[redacted]` marker, including
a coincidental occurrence in a name. Masking can make different findings identical.
An exception must agree with both the package and the recorded policy. Without an
exception the package status must match the ordered decisions combined by
AND (maximum severity) and OR (minimum severity). WITH stays attached to its term.
The standalone script trusts individual leaf decisions and has no SPDX database.
The script checks selected fields, totals and settings. A complete schema validator
and native client end-to-end tests remain outside this check.

## Agensi candidate

Generate a fresh archive from a reviewed commit in a clean checkout.

```sh
mkdir -p dist
TZ=UTC git archive --format=zip -o dist/licensecheck-audit-rc.3.zip d248f49ffe4fb9bc14d8885e3369a697a3ab4a95 LICENSE skills/licensecheck-audit
python3 validation/agensi.py dist/licensecheck-audit-rc.3.zip
```

[Packaging rules](https://www.agensi.io/docs/packaging) accept a ZIP with a named
SKILL.md and supporting text files. This package includes one skill and a script,
without bundled dependencies, links, plugins or binaries. [Marketplace scope](https://www.agensi.io/docs/what-you-can-sell)
requires a usable workflow without a separate service or account controlled by the seller.
Review supplied reports directly if there is no local tool. Describe the CLI as optional.
The paid value proposition is guided review, comparison and triage. No online tool
calls are required. The workflow adds zero API fees. Agent, marketplace and payment
costs depend on the user's arrangements. Require a quote and explicit approval
before any paid step.

[Agensi terms](https://www.agensi.io/terms) require users to be at least 18 with
capacity to contract. No guardian override was verified. Do not proceed for an
ineligible user. The reviewed terms describe a 70% creator share and 30% platform
share on the net sale price excluding tax. Check current terms, distribution rights,
refunds, privacy, eligibility and payment provider requirements before submission.
Paid listing requires enabled payouts via Stripe Connect or Zoneless and marketplace
review. Obtain separate approval before account creation, seller registration,
terms acceptance, payment or payout setup, upload or publication. Local checks
establish neither listing approval nor live platform compatibility.
