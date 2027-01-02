# Independent comparison of published projects

VERIFIED on macOS arm64 with Node 26.13.0 and npm 11.20.0. See the
[release-by-release table](corpus.md). This sample uses 41 distinct public
upstream repositories. It covers their published npm runtime trees, excluding
development installs and full repository builds. Versions were chosen to cover
small libraries, frameworks, CLI tools, parsers, nested installs, copyleft and
compound declarations. The sample cannot establish population-wide accuracy.

## Reproduce

Run from the checkout on macOS or Linux with Node 22+ and npm 11.

```sh
node validation/corpus/check.mjs > /tmp/licensecheck-corpus.md
diff -u docs/rc2/corpus.md /tmp/licensecheck-corpus.md
```

This opt-in validation download uses public npm tarballs pinned by SHA-512 in
[the fixture lock](../../validation/corpus/package-lock.json). It uses npm ci
with scripts, audit and funding requests disabled in a fresh temporary directory.
Some intentionally pinned older versions are deprecated, including glob 11.0.1.
Never run the installed packages or use this fixture as a production dependency.
They are excluded from the published CLI. Scanning itself is offline.

1. Compare sorted canonical paths with npm ls --all --parseable and the lock.
   Verify versions and declarations against the lock, removing one pair of
   outer parentheses for the two compound cases. These sources share publisher
   metadata and do not independently establish legal terms.
2. Isolate each nested release tree and rescan without the lock or consumer manifest.
   Compare every path, version, name, expression, risk and policy result. A mismatch,
   missing subtree, partial scan or unexpected exit fails the script.
3. For independent evidence, the [GitHub license endpoint](https://docs.github.com/en/rest/licenses/licenses#get-the-license-for-a-repository)
   uses Licensee to classify repository text. We took repository and gitHead
   from the version-specific npm registry records. For Prettier we resolved
   release tag 3.5.3 to a commit. All [snapshots](../../validation/corpus/upstream.json)
   pin commit, path, decoded SHA-256 and GitHub verdict. To recheck one,
   request GET /repos/{repo}/license?ref={ref} with those values, compare
   license.spdx_id and the digest of base64-decoded content. Service results
   may change over time. The script uses frozen observations and hashes the
   installed license files independently. The table links directly to source.
   Only the 41 primary releases have this separate upstream comparison.

## Findings

- All 314 installed paths matched. Default policy flagged ua-parser-js and
  warned on axe-core. The other 39 trees passed. The combined nonzero exit
  was expected. 33 primary IDs matched exactly, six upstream responses returned
  NOASSERTION, and two warrant additional review. This is not an accuracy score.
- File bytes agreed for 40 projects. React's MIT copyright line named Facebook
  in the package and Meta Platforms upstream. The license identifier agreed.
- **pako** declares MIT AND Zlib. GitHub detected MIT at the root.
  The distribution also contains Zlib notices in lib/zlib, including adler32.js.
  Retain both terms. **ua-parser-js** declares AGPL-3.0-or-later. GitHub's
  AGPL-3.0 does not resolve the later-version choice. Keep the publisher's
  expression and require review.
- **NOASSERTION** remains unresolved for automated comparison. Manual inspection
  found the MPL 2.0 title for axe-core, MIT wording for lodash and redux,
  redistribution and non-endorsement clauses in source-map, and an explicit
  BSD or GPL version 2 choice in node-forge. Marked includes separate notices
  for Markdown alongside the main MIT terms. Preserve and inspect those notices.
  LICENSECHECK does not interpret arbitrary embedded prose. A policy pass on
  the manifest alone cannot settle bundled attribution or distribution duties.

## Live upstream verification

Run `node validation/corpus/verify-upstream.mjs` from the checkout with an
authenticated GitHub CLI. This opt-in check queries only the public repositories
and fixed commits listed in upstream.json. It stops on the first request error,
changed path, changed SPDX verdict or different decoded SHA-256. It never
updates the frozen evidence. The 2027-01-01 repeat matched **41 of 41 stored
observations**, including the six NOASSERTION verdicts. The regenerated
installed-tree table also matched the committed table byte for byte.
