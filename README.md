<div align="center">

**English** · [한국어](docs/readme/README_ko.md)

# licensecheck: Audit node_modules Licenses

### Find GPL, AGPL and unknown licenses hiding in your dependencies.

**Know your dependencies' licenses before you ship a product.**

[![CI](https://github.com/6to90/licensecheck/actions/workflows/ci.yml/badge.svg)](https://github.com/6to90/licensecheck/actions/workflows/ci.yml)
[![GitHub stars](https://img.shields.io/github/stars/6to90/licensecheck?style=flat-square&logo=github)](https://github.com/6to90/licensecheck/stargazers)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)
![dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen?style=flat-square)
![node 18+](https://img.shields.io/badge/node-%E2%89%A518-339933?style=flat-square)

**[Source](https://github.com/6to90/licensecheck) · [Issues](https://github.com/6to90/licensecheck/issues) · [LLM Community](https://www.llm-community.com/board/showcase)**

[Quick start](#quick-start) · [Real runs](#real-runs) · [How it works](#how-it-works) · [What it checks](#what-it-checks) · [FAQ](#faq) · [Documentation](#documentation)

<code>npx github:6to90/licensecheck</code>

</div>

> [!IMPORTANT]
> Get licensecheck only from [6to90/licensecheck](https://github.com/6to90/licensecheck). Run it with `npx github:6to90/licensecheck`; it has zero dependencies and does not install anything else. A similarly named package or a copied README does not make a download official.

<div align="center">

<br />

<img src="docs/assets/demo.svg" alt="licensecheck terminal output from a real run" width="900" />

<br /><br />

</div>

---

One transitive GPL or AGPL package can change what you are allowed to do with your own code. licensecheck reads every package in `node_modules`, including nested copies and the pnpm store, and sorts them into permissive, weak copyleft, strong copyleft and unknown.

It is not legal advice. It tells you which packages to read first.

## Quick start

Needs [Node.js 18+](https://nodejs.org/). Nothing to install: `npx` fetches it from GitHub and runs it.

```bash
npm install                                    # licensecheck reads node_modules
npx github:6to90/licensecheck                  # classify every dependency
npx github:6to90/licensecheck --fail-on=weak   # strict policy for CI
npx github:6to90/licensecheck --production     # follow installed dependencies from the root package.json
```

### Enforce a license policy in CI

```yaml
- run: npm ci
- run: npx github:6to90/licensecheck --fail-on=weak   # strong | weak | unknown
```

## Real runs

<table>
<tbody>
<tr>
<td>
<h3>Run on a real Next.js app</h3>
<p>1,197 packages including nested ones: 1,188 permissive, 7 weak copyleft, 0 strong copyleft, 2 source-available (FSL) to read yourself.</p>
</td>
</tr>
<tr>
<td>
<h3>SPDX expressions</h3>
<p>`MIT OR GPL-3.0` counts as permissive (you choose); `MIT AND GPL-3.0` counts as strong copyleft (both apply).</p>
</td>
</tr>
<tr>
<td>
<h3>Never skips quietly</h3>
<p>A broken `package.json` is reported as unknown instead of being skipped.</p>
</td>
</tr>
</tbody>
</table>

## How it works

licensecheck walks `node_modules` recursively (deduplicating symlinks by real path), reads the `license` field of each `package.json`, and classifies it. `UNLICENSED` (proprietary) and unrecognized identifiers are reported as unknown.

`--production` starts at the root `package.json` and follows only `dependencies` at each step. A package used only by development tools is left out; a package also used by the app stays in. This scans installed packages, not a lockfile.

## What it checks

- **permissive**: MIT, ISC, BSD, Apache-2.0, OFL. Generally fine, keep the notices.
- **weak copyleft**: LGPL, MPL, EPL. Usually fine if you do not modify the library.
- **strong copyleft**: GPL, AGPL, SSPL. Can force you to open your own code, so read it.
- **unknown**: `UNLICENSED`, FSL, missing or unparseable. Read it yourself.

### Exit codes

`0` ok · `1` policy violated (`--fail-on`, default `strong`) · `2` error.

### Limits

Reads the `license` field only (not LICENSE files); parentheses in SPDX expressions are flattened.

## FAQ

<details>
<summary><strong>Is this legal advice?</strong></summary>

No. It reads the `license` field of each package and tells you where to look. Ask a lawyer for decisions.

</details>

<details>
<summary><strong>Does it support Yarn PnP?</strong></summary>

No, there is no `node_modules` to read. Use npm, pnpm or Yarn with `nodeLinker: node-modules`.

</details>

<details>
<summary><strong>Why is a font license "permissive"?</strong></summary>

OFL (SIL Open Font License) is treated as permissive. Fonts are rarely the problem.

</details>

## Documentation

- [Source](licensecheck.mjs): a single file, no build step.
- [Tests](licensecheck.test.mjs): `npm test` (Node 18, 20 and 22 in CI).
- [CI workflow](.github/workflows/ci.yml)
- [Security policy](SECURITY.md)

## Community & Support

- **Bugs, false positives, ideas**: [Open a GitHub issue](https://github.com/6to90/licensecheck/issues)
- **Discussion**: the project posts on [LLM Community](https://www.llm-community.com/board/showcase)
- **Star the repo if it saved you a deploy.**

## More pre-launch checks

| Tool | Catches |
|---|---|
| [launchcheck](https://github.com/6to90/launchcheck) | missing security headers, SEO tags, expiring TLS, broken links |
| [secretscan](https://github.com/6to90/secretscan) | API keys and private keys about to be committed |
| [envcheck](https://github.com/6to90/envcheck) | env vars your code needs that `.env.example` forgot |

## Contributing

Found a false positive or a missing pattern? [Open an issue](https://github.com/6to90/licensecheck/issues) with the smallest example you can share, or [send a pull request](https://github.com/6to90/licensecheck/pulls).

See [CONTRIBUTING.md](CONTRIBUTING.md) for the dev setup. Tests run with `npm test`.

## Disclaimer

Use licensecheck only on projects and sites you own or are authorized to examine. Results are heuristic; they are not a security audit or legal advice and come with no warranty.

## License

[MIT](LICENSE)

licensecheck has zero dependencies, so there is no third-party code to attribute.
