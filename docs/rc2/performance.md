# RC.2 repeatability and fault injection

VERIFIED on macOS 26.5.2 arm64, 8 GiB RAM, Node 26.13.0.
[Raw samples](bench.jsonl) are paired in execution order per size. One warm-up
per version and size was discarded. Seven measured child processes per version
used the same flat MIT fixtures. Order alternated each round. Measurement
includes process startup, the same synchronous fs instrumentation and output
capture. Setup and cleanup are outside the timer. Count zero runs --version.
MAD is the median absolute deviation around the median. RSS is the highest
child maximum across the seven runs, in KiB. OS caching and other workloads
were not controlled.

|Packages|RC.1 median ms|MAD ms|Peak KiB|RC.2 median ms|MAD ms|Peak KiB|
|---:|---:|---:|---:|---:|---:|---:|
|0|56.73|1.67|45648|56.87|1.38|45712|
|100|67.93|0.46|50912|67.87|1.73|51488|
|1000|132.10|1.82|59920|136.48|3.18|59632|
|5000|403.01|1.18|78624|405.72|3.28|78544|
|10000|807.15|21.61|102592|812.11|44.54|103072|

The 10,000-package median difference of 4.96 ms is smaller than observed
variation. No speedup is established. The RC.2 sample includes a 1,183.87 ms
run. This synthetic result cannot predict arbitrary real projects.

```sh
baseline=$(mktemp -d)
git archive 74aa15f | tar -x -C "$baseline"
node tools/bench.mjs "$baseline/licensecheck.mjs" "$PWD/licensecheck.mjs"
```

## Package managers

With npm 11.20.0, pnpm 11.15.1 and Yarn Classic 1.22.22 on PATH, run
`node validation/managers.mjs` as a non-root POSIX user. It packs a local
MIT fixture, installs that tarball with each real manager offline, renames the
installed entry, corrupts its real manifest, denies read permission and creates
a self-link. Each mutation is isolated or restored. See [all outcomes](managers.tsv).

All nine fault cases blocked sign-off with exit 2. Removing pnpm's direct
link still left a visible store copy, correctly producing PARTIAL. npm and
Yarn had no remaining copy and returned FAILED. All three cycle cases
terminated with one package and at least one duplicate visit. These tests
exercise installed layouts, not YAML workspace support or Yarn PnP.
