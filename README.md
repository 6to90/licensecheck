# licensecheck

**Is there a GPL package hiding in your `node_modules`?** Find out before you ship a product — in one command.
*(한국어: node_modules 안의 GPL/AGPL 등 카피레프트·불명 라이선스를 찾아줍니다.)*

![CI](https://github.com/6to90/licensecheck/actions/workflows/ci.yml/badge.svg) ![license](https://img.shields.io/badge/license-MIT-blue) ![deps](https://img.shields.io/badge/dependencies-0-brightgreen) ![node](https://img.shields.io/badge/node-%E2%89%A518-339933)

```bash
npm install && npx github:6to90/licensecheck
```

Real output from a Next.js app (1,197 packages including nested ones):

```
1197 packages: 1188 permissive, 7 weak copyleft, 0 STRONG COPYLEFT, 2 unknown
  [unknown] @sentry/cli@2.58.6  FSL-1.1-MIT
  [unknown] @sentry/cli-darwin@2.58.6  FSL-1.1-MIT
  [weak copyleft] @img/sharp-libvips-darwin-arm64@1.3.4  LGPL-3.0-or-later
  [weak copyleft] axe-core@4.12.1  MPL-2.0
  [weak copyleft] elkjs@0.11.1  EPL-2.0
  [weak copyleft] lightningcss@1.32.0  MPL-2.0
  [weak copyleft] lightningcss-darwin-arm64@1.32.0  MPL-2.0
  [weak copyleft] lightningcss@1.33.0  MPL-2.0
```

## Use in CI

```yaml
- run: npm ci
- run: npx github:6to90/licensecheck --fail-on=weak   # strong | weak | unknown
```

## How it classifies

| Class | Examples | Meaning for a closed-source product |
|---|---|---|
| permissive | MIT, ISC, BSD, Apache-2.0, OFL | generally fine, keep the notices |
| weak copyleft | LGPL, MPL, EPL | usually fine if you don't modify the library |
| **strong copyleft** | GPL, AGPL, SSPL | can force you to open your own code — read it |
| unknown | UNLICENSED, FSL, missing, unparseable | read it yourself |

SPDX expressions are understood: `MIT OR GPL-3.0` is permissive (you choose), `MIT AND GPL-3.0` is strong copyleft (both apply). Nested `node_modules` and the pnpm store are scanned; a broken `package.json` is reported as unknown, never skipped. Package text is sanitized before printing.

## Exit codes

`0` ok · `1` policy violated (`--fail-on`, default `strong`) · `2` error.

## Limits

Reads each package's `license` field only — not LICENSE files — and is **not legal advice**. Yarn PnP (no `node_modules`) is unsupported. Parentheses in SPDX expressions are flattened, not fully parsed.

## More pre-launch checks

| Tool | Catches |
|---|---|
| [launchcheck](https://github.com/6to90/launchcheck) | missing security headers, SEO tags, expiring TLS, broken links |
| [secretscan](https://github.com/6to90/secretscan) | API keys and private keys about to be committed |
| [envcheck](https://github.com/6to90/envcheck) | env vars your code needs that `.env.example` forgot |
| [licensecheck](https://github.com/6to90/licensecheck) | GPL/AGPL and unknown licenses hiding in `node_modules` |

Zero dependencies, MIT, one command each. Issues and PRs welcome — see the repo issues for ideas.
