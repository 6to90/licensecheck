# LICENSECHECK 2.0.0-rc.3 release evidence

**CLI source and verified local tarball — conditional go for the documented
installed scope.** The independent release review supported a local trial
and called for updating both quick starts and the changelog. Those files now
target RC.3. A public release requires separate approval.

**npm registry — no-go.** The read-only check below returned version 1.3.0
and git://github.com/marcello3d/node-licensecheck.git. The existing local
package and command names preserve offline upgrades. The package is marked
private to prevent accidental registry publication. Choose and verify a
publisher-controlled name and retest migration before any registry release.

```sh
npm view licensecheck version repository.url --registry=https://registry.npmjs.org
```

**Commercial Skill — no-go.** The [local client and model evidence](skill.md)
supports evaluation. Cursor authentication, live marketplace delivery, seller
eligibility and launch approval remain open. See the [English listing](agensi.md).
No account registration, paid inference, merge, tag, release or publication
was part of these checks.

## Independent audit and regression evidence

The starting point was [8ca13b3](https://github.com/6to90/licensecheck/commit/8ca13b30a36858b349bfe9de8daaeb4e9504c03d).
An independent agent ran local synthetic cases in an isolated archive. Four
strict scans incorrectly returned COMPLETE / PASS. Each corresponding CLI
regression failed against RC.2 before the [fix](https://github.com/6to90/licensecheck/commit/4b385138e59885a381ad65fbb8778829229a7fd3).
The reviewer independently verified all six corrections and three positive
controls in a fresh archive. Its focused test run passed 27 tests.

|Severity and location|RC.2 reproduction and cause|RC.3 verification|
|---|---|---|
|P1 lib/scan.mjs walk|A case-insensitive disk resolved .PNPM as .pnpm but literal matching skipped GPL in a store slot.|Follow the actual lookup. GPL returned VIOLATION, exit 1. On a case-sensitive disk a different hidden folder stays outside scope.|
|P1 lib/scan.mjs inspect|A missing required dependency with a null optional override escaped the presence check.|Validate dependency specifications as strings. PARTIAL, exit 2 with an installed MIT control.|
|P1 lib/evidence.mjs analyze|A matching name and version at a lock link placeholder supplied MIT to an unknown physical package.|Reject misplaced links. UNKNOWN, PARTIAL and exit 1 under strict policy.|
|P1 lib/evidence.mjs analyze|An embedded line break in a LICENSE suffix hid a conflicting GPL tag from the filename regex.|Match the prefix and separator. PARTIAL, exit 2.|
|P2 lib/scan.mjs visit|Sanitizing a control character could collapse two paths to the same displayed key.|Changed paths block completion. PARTIAL, exit 2.|
|P2 lib/spdx.mjs parse|A 4096-character expression could normalize to 4097 characters and fail a second parse.|Reject oversized canonical forms at parse time. The adjacent 4096-character result round-trips.|

[Filesystem fixtures](../../test/audit.test.mjs) and [expression tests](../../test/spdx.test.mjs)
record the exact inputs. No open P0 or P1 remained in this bounded review.
Residual risks include concurrent filesystem changes, untrusted declarations,
unsupported loaders, fabricated evidence and legal interpretation. See
[security limits](../../SECURITY.md) and [scope](../architecture.md).

## Test record

On macOS 26.5.2 arm64, Node 26.13.0 and npm 11.20.0, the baseline passed
26 tests. RC.3 passed 30 tests with no failures or skips. The focused SPDX
and policy run measured 100% lines, functions and branches in both modules.
It includes 500 generated trees with seed 6302 and a finite policy oracle.
This is empirical coverage. There is no proof of correctness on arbitrary inputs.

- The [fix run](https://github.com/6to90/licensecheck/actions/runs/53239333238),
  [upgrade matrix](https://github.com/6to90/licensecheck/actions/runs/53239519904)
  and [Skill run](https://github.com/6to90/licensecheck/actions/runs/53239772773)
  passed on Ubuntu Node 18/20/22/24/26, Windows Node 24 and macOS Intel Node 24.
  Check the [branch runs](https://github.com/6to90/licensecheck/actions/workflows/ci.yml?query=branch%3Adev%2Flicensecheck-2-rc3)
  for the checked-out revision. The upgrade matrix packs the original RC.2
  source and tests installed version, command, dependency tree and removal.
- The [41-project comparison](../rc2/corpus.md) reproduced byte-for-byte from
  cached public packages, 314 installed paths and frozen upstream observations.
  No fresh upstream classification is claimed. The [15 manager cases](../rc2/managers.tsv)
  matched on npm 11.20.0, pnpm 11.15.1 and Yarn Classic 1.22.22.
  Historical [timings](../rc2/performance.md) describe RC.2 only.
- The pinned README URL returned RC.3 COMPLETE / PASS on a synthetic
  project. Offline install, update, rollback, re-update and removal passed
  using physical paths with spaces. npm ls listed only this CLI. Using a
  symlinked macOS /var prefix in a separate trial produced ELSPROBLEMS
  despite working commands. See [migration](../usage.md#upgrade-from-rc1-or-rc2).
- An independent reviewer passed all 30 offline tests and ZIP validation at
  d248f49 and repeated the upgrade contract using the pinned baseline.

## Rebuild and verify

Use a fresh full checkout of this RC.3 revision with LF line endings, Node
26.13.0, npm 11.20.0, Git 2.50.1 and Python 3.9.6. No build or dependency
installation is needed. The ZIP uses the fixed Skill revision because Git
embeds commit metadata. Use a fresh output directory. Other toolchains can
produce different archive bytes. Compare against [SHA256SUMS](SHA256SUMS)
from a trusted revision.

```sh
set -eu
mkdir dist
npm pack --offline --ignore-scripts --pack-destination dist
TZ=UTC git archive --format=zip -o dist/licensecheck-audit-rc.3.zip d248f49ffe4fb9bc14d8885e3369a697a3ab4a95 LICENSE skills/licensecheck-audit
python3 validation/agensi.py dist/licensecheck-audit-rc.3.zip
(cd dist && shasum -a 256 -c ../docs/rc3/SHA256SUMS)
npm test
node --experimental-test-coverage --test test/spdx.test.mjs
```

To exercise an upgrade, first run the baseline pack step from
[CI](../../.github/workflows/ci.yml) and run
`LC_RC2_TARBALL="$(pwd -P)/dist/licensecheck-2.0.0-rc.2.tgz" npm test`.
The optional manager, corpus and agent checks have separate prerequisites
described in [RC.2 methods](../rc2/README.md) and [client evidence](skill.md).
