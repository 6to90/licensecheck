# 2.0.0-rc.1 verification record

## VERIFIED

The engine and package tests at [384d71c](https://github.com/6to90/licensecheck/commit/384d71c)
passed [Ubuntu CI](https://github.com/6to90/licensecheck/actions/runs/53145727188).
Local verification used macOS 26.5.2 arm64, 8 GiB, Node 26.13.0 and npm 11.20.0.
Run `npm test` for the original assertion suite and 19 named tests. These include
a 1,000-package piped report, symlink launcher, permission failure, external links,
cycles, invalid UTF-8 and duplicate keys, malicious controls, strict and exception
rules, incomplete scans, package contents and a clean offline npm install.
The local skill validator accepted the frontmatter. A separate agent evaluated
two reports and withheld sign-off when the installation methods differed.

- All 740 license and 86 exception IDs round-tripped. Seed 6302 generated 500
  trees up to depth five. Tests cover all pairs from four representative terms
  and precedence against a third GPL term.
- A separate local differential run used npm's existing spdx-expression-parse
  4.0.0. For three positions over MIT, ISC, MPL-2.0 and GPL-2.0-only, both
  operators at both joins and three grouping choices yielded 768 comparisons.
  Risk evaluated by that parser's tree agreed before and after normalization.
  This bounded comparison does not prove every grammar or policy case.
- Real npm 11.20.0, pnpm 11.15.1 and Yarn Classic 1.22.22 installations of
  three synthetic local file dependencies each returned COMPLETE and PASS.
  They contained regular, development and optional root dependencies. pnpm
  deduplicated three links. Peer, deep, workspace and cycle layouts were fixtures.
- A separate scan of the installed npm CLI found 143 packages and exited 2.
  The legacy qrcode-terminal declaration used the non-SPDX string Apache 2.0.
  Four declared workspace paths were unavailable. This PARTIAL result is a
  diagnostic example, excluded from performance comparisons.

## Synthetic performance

Run `node tools/bench.mjs`. For the baseline, extract licensecheck.mjs and
package.json from 6df752f into a temporary directory and pass the extracted
script path to the same harness. It creates flat MIT manifests and checks
the count. Measurements include child startup and stdout capture, excluding
fixture creation. RSS is the child maximum in KiB. Calls count instrumented
synchronous Node fs entry points, including directory opens, excluding
Dir.readSync iterations and OS internals. Both flat fixtures had zero
duplicate instances. Throughput includes startup. These are single observations,
subject to warm caches and scheduling, with no statistical speedup claim.

|Packages|0.2 ms|RC ms|0.2 / RC µs per package|0.2 / RC max RSS KiB|0.2 / RC fs calls|
|---:|---:|---:|---:|---:|---:|
|--version|70.12|66.04|—|44144 / 45536|7 / 46|
|100|108.58|72.42|1086 / 724|49408 / 50768|410 / 958|
|1000|151.18|133.34|151 / 133|51392 / 59712|4010 / 9058|
|5000|412.55|403.39|83 / 81|57728 / 78304|20010 / 45058|
|10000|712.50|803.15|71 / 80|59936 / 102624|40010 / 90058|

At 10,000 packages this is approximately 14,035 versus 12,451 packages/s.
The RC does additional file and evidence checks and retains more data.
A separate pre-change baseline measured 735.47 ms at 10,000 packages.

## INFERRED and UNVERIFIED

No open P0 or P1 was identified in the bounded review. This is a conditional
candidate for local trials. The arguments in [architecture](architecture.md)
are informal. Exhaustive grammar equivalence, all filesystem races, forced
out-of-memory termination, Windows, other package manager versions, actual
native agent hosting and live marketplace acceptance remain unverified.
No SBOM export was added. The inventory cannot attest to all shipped components.
Publishing, seller setup and payments require separate authorization.

## Installation follow-up

FAILED on first validation with npm 11.20.0 on macOS using an aliased /var
temporary prefix and a tarball in another directory. The CLI ran, but npm ls
reported ELSPROBLEMS and the generated lockfile mixed /var and /private/var paths.
VERIFIED with a fresh installation of the same tarball using the canonical
/private/var prefix. npm ls --all showed only licensecheck and the installed
executable audited that installation as COMPLETE and PASS. Use physical paths
for temporary prefixes. The install test now checks the actual dependency tree.
