# licensecheck

See what licenses your `node_modules` ships before you launch a product. Zero dependencies, Node 18+.

```bash
npx github:6to90/licensecheck           # current project (run npm install first)
npx github:6to90/licensecheck ./app --json
```

Example (a real Next.js app, 873 packages):

```
873 packages: 865 permissive, 5 weak copyleft, 0 STRONG COPYLEFT, 3 unknown
  [unknown] @sentry/cli@2.58.6  FSL-1.1-MIT
  [weak copyleft] axe-core@4.12.1  MPL-2.0
```

Each package is classified as permissive (MIT, ISC, BSD, Apache-2.0, …), weak copyleft (LGPL, MPL, EPL),
**strong copyleft** (GPL, AGPL, SSPL) or unknown. SPDX expressions are handled: `MIT OR GPL-3.0` counts as
permissive (you may choose), `MIT AND GPL-3.0` counts as strong copyleft (both apply).
Exit code 1 if any strong-copyleft package is found, so you can use it in CI.

## Limits
- Reads the `license` field of each package's `package.json` only — it does not read LICENSE files and is **not legal advice**.
- Scans nested `node_modules` and the pnpm store; unreadable `package.json` files are reported as unknown rather than skipped. Yarn PnP (no `node_modules`) is not supported.
- Package fields are sanitized (control characters replaced) before printing.
- Parentheses in SPDX expressions are stripped rather than fully parsed.
- `UNLICENSED` (proprietary) and unrecognized identifiers are reported as unknown. Source-available licenses (e.g. FSL, BUSL) are reported as "unknown" on purpose: read them yourself.

MIT
