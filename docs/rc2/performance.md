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

## Second batch after the implicit lock identity fix

The first batch above used 8c11620. A second independent batch used e79844a
against the same RC.1 checkout, same machine, harness and fixtures. This workload
has no lockfile, so it does not time lock parsing. All [second-batch samples](final-bench.jsonl)
are retained, including the increased dispersion. Both batches together contain
140 measured processes, with warm-ups excluded. The third batch below repeats the same engine.

|Packages|RC.1 median ms|MAD ms|Peak KiB|RC.2 median ms|MAD ms|Peak KiB|
|---:|---:|---:|---:|---:|---:|---:|
|0|56.97|0.49|45664|56.32|0.12|45584|
|100|67.48|0.39|50784|68.16|0.51|51088|
|1000|133.27|1.18|59952|132.61|0.93|59536|
|5000|406.63|2.90|78544|416.35|8.54|78336|
|10000|861.92|76.74|102576|939.62|155.99|102848|

At 10,000 packages the second RC.2 median was 77.70 ms higher. The variability
precludes attributing this difference to a specific code change. Across both
batches the RC.2 peak was 103,072 KiB, about 100.7 MiB.

## Independent rerun of the measurements

The [third batch](recheck-bench.jsonl) reran the original RC.1 archive and
the unchanged RC.2 CLI from 40261eb with the same harness and machine.
The run added 70 measured child processes. Median, MAD and peak RSS were
checked independently using Python statistics and the raw sample arrays.

|Packages|RC.1 median ms|MAD ms|Peak KiB|RC.2 median ms|MAD ms|Peak KiB|
|---:|---:|---:|---:|---:|---:|---:|
|0|57.05|1.68|45696|55.67|0.87|45632|
|100|67.39|0.50|50864|67.82|0.45|51184|
|1000|131.31|0.86|59936|131.80|0.70|59536|
|5000|511.50|53.70|79008|438.55|24.73|79280|
|10000|767.93|1.93|102528|770.99|2.98|103072|

The three 10,000-package RC.2 medians range from 770.99 to 939.62 ms.
The host varied substantially across runs. No consistent speed improvement
is demonstrated.
