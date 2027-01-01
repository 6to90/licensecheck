# LICENSECHECK 2.0

[한국어](docs/readme/README_ko.md) · [CLI and policy](docs/usage.md) · [Architecture and limits](docs/architecture.md) · [Agent workflow](docs/agents.md)

Audit licenses in an installed Node.js project before release. LICENSECHECK
shows which packages need review, where their declarations came from, and
whether the scan finished. It runs offline with Node.js 18+ and zero runtime
dependencies.

**Release candidate 2.0.0-rc.1.** Use a reviewed checkout of
[6to90/licensecheck](https://github.com/6to90/licensecheck) on the
`dev/licensecheck-2` branch. The examples below run from that checkout.
The target project needs an existing `node_modules` directory.

```sh
node licensecheck.mjs /path/to/app
node licensecheck.mjs /path/to/app --detail
node licensecheck.mjs /path/to/app --strict --report=json
node licensecheck.mjs /path/to/app --markdown
```

For a local installation, run `npm pack --ignore-scripts` in the reviewed
checkout. Install the resulting tarball in a separate tools directory with
`npm install --offline --ignore-scripts --no-audit --no-fund /path/to/licensecheck-2.0.0-rc.1.tgz`.
Run `./node_modules/.bin/licensecheck /path/to/app` from that directory.
No build, API key or hosted service is required.

## Read a result

Check **scan status first**. Only COMPLETE covers the supported installed scope.
PARTIAL and FAILED block sign-off, even when no violation has been established.
The default policy fails on strong copyleft and selected restrictive licenses.
Weak copyleft and unknown terms produce warnings. Use `--strict` to block warnings.

| Example declaration | Default policy | What to review |
|---|---|---|
| MIT OR GPL-3.0-only | PASS | Confirm which alternative you will use. |
| MIT AND GPL-3.0-only | VIOLATION | Both terms apply under the expression. |
| LicenseRef-Internal | WARNING | Obtain the actual terms. |
| MIT WITH bogus | INDETERMINATE | Fix the invalid exception or investigate the metadata. |

Exit 0 means a complete pass or warning. Exit 1 reports a known policy violation.
Exit 2 reports other scan or configuration failures. Always check the exit code.
For automation use `--ci` or `--report=json`. The old `--json` flag returns a package array.

## Scope

The scanner follows in-project links, nested and scoped packages, the local
pnpm store and simple npm-style workspaces. It checks package metadata, matching
npm lock entries and explicit SPDX tags in license-related files. It records
unrecognized text files for manual review. A lockfile alone cannot establish
what is installed. Yarn PnP and YAML-only workspace discovery are unsupported.

Risk labels are triage heuristics. Review actual terms, notices, modifications,
linking, distribution and network use with qualified counsel when needed.
A passing policy does not establish legal compliance.

## Project

- [Usage, CI, migration and schema](docs/usage.md)
- [Verification results and benchmarks](docs/verification.md) and [audit findings](docs/audit.md)
- [SPDX identifiers and provenance](SPDX-DATA.md)
- [Contributing](CONTRIBUTING.md), [security](SECURITY.md) and [release notes](CHANGELOG.md)

[MIT](LICENSE) · Copyright 2026 6to90
