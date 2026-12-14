# ADR-234: Benchmarks Stop When the Median Settles

## Status

**Accepted** - 2026-12-14

## Context

`sdxc-bench compare` ([ADR-233](./ADR-233-package-benchmarks-in-sdxc-bench.md)) timed every
library on every case for a fixed window: 500 ms of warmup, then at least 2.5 s and 10 calls,
each in a fresh process, on Bun and Node. Most compared calls take a few milliseconds, so the
median a README publishes settled within the first few hundred milliseconds and the rest of the
window repeated it. A suite of 8 cases and 5 libraries spent over four minutes per run, and a
package optimized against its rivals reruns its suite several times.

## Decision

A measurement stops once its median settles:

- **Warmup:** at least 3 calls and 200 ms.
- **First check:** after 30 timed calls and 300 ms, so the p95 the noise check reads comes from
  enough calls.
- **Settled:** the median of all calls lies within 1% of the median of the first half. A warmup
  still running, or a machine growing busier, moves the later calls away from the earlier ones
  and keeps the run going. Later checks run each time the sample count grows by 10%.
- **Ceiling:** 2.5 s and at least 10 calls, the old window, so a drifting or slow call is timed
  exactly as before.

A native harness (`measure`) receives the ceiling as its fixed window, since it times calls
outside the runner.

A run that only prints (`--check`) no longer reruns noisy measurements; it lists them. Only the
run that writes the README pays for reruns, and `--case` / `--library` filters are refused
without `--check`, so a partial table is never published.

## Consequences

- Measured back to back on one machine, full runs of the uuid, qr, yaml and structured-fields
  suites took 99–112 s instead of 367–372 s. Per row, the median differed from the fixed
  window's by 2.6–3.7% (median over rows), as much as two fixed-window runs differ from each
  other (2.7–3.6%).
- On average a row measured about 2% slower on Node and 0–4% faster on Bun than under the
  fixed window, within the up to 4.4% two fixed-window runs drifted apart.
- The p95 of a fast call comes from fewer calls, so a run lists a noisy row a little more often
  (0–3 per suite against 0–1); the 1.5× noise check and its reruns on the publishing run still
  guard the table.
- A call slower than about 80 ms never reaches the first check and runs the old window.
