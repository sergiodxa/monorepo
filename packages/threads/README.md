# @sdxc/threads

A warm worker pool that runs a module's export off the main thread on Node, Bun and browsers, and inline on Cloudflare Workers.

## Installation

```sh
npm add @sdxc/threads
```

## Usage

Put the work in a module of its own, then name the module and the export:

```typescript
// resize-job.ts
import type { Thread } from "@sdxc/threads";

export function resize(pixels: Uint8ClampedArray, width: number, thread: Thread) {
	let output = shrink(pixels, width);
	thread.transfer(output.buffer);
	return output;
}
```

```typescript
import { offload } from "@sdxc/threads";
import { isFailure } from "@sdxc/result";

let result = await offload<Uint8ClampedArray>(
	new URL("./resize-job.js", import.meta.url),
	"resize",
	[pixels, 420],
	{ transfer: [pixels.buffer] },
);
if (isFailure(result)) console.error(result.error.code, result.error.cause);
else draw(result.data);
```

Cancel with a signal: a queued job is dropped, and a running one has its thread terminated and replaced.

```typescript
let result = await offload(url, "render", [scene], { signal: AbortSignal.timeout(2_000) });
```

Report progress from a running job, and share memory with it:

```typescript
// decode-job.ts
export function decode(bytes: Uint8Array, rows: SharedArrayBuffer, thread: Thread<number>) {
	let view = new Uint8ClampedArray(rows);
	for (let row = 0; row < height; row++) {
		decodeRow(bytes, row, view);
		thread.progress(row + 1);
	}
}
```

```typescript
import { offload, Progress } from "@sdxc/threads";

let progress = new Progress<number>();
let rows = new SharedArrayBuffer(width * height * 4);
let done = offload(url, "decode", [bytes, rows], { progress });
for await (let ready of progress) paint(rows, ready);
await done;
```

## API

### `offload<T>(module: URL | string, name: string, args?: unknown[], options?: Pool.OffloadOptions): Promise<Result<T, ThreadError>>`

Imports `module` on a thread of the shared `pool`, calls its export `name` with `args` followed by a `Thread`, and resolves to what it returns. It never rejects: every problem is a `ThreadError` in the result. Arguments and results are structured-cloned unless transferred.

- `options.signal`: drops the job while queued, or terminates its thread while running; the result is an `aborted` error with the signal's reason as `cause`.
- `options.transfer`: buffers in `args` to move instead of copy.
- `options.progress`: a `Progress` that receives every `thread.progress()` value.
- `options.load`: imports the module where jobs run inline. On Cloudflare Workers, pass `() => import("./job.js")` so the bundler includes the module.

### `Pool`

A set of warm threads, each running one job at a time, with a queue in front. Threads start on demand, keep a process alive only while they work, and a thread that crashes or is terminated is replaced. `new Pool({ size })` defaults to `min(4, cores - 1)`.

- `pool.offload(...)`: as `offload`, on this pool.
- `pool.close()`: terminates every thread; running and queued jobs resolve to a `closed` error, and a later `offload` starts threads again.
- `pool.threaded`: `false` on Cloudflare Workers, where jobs run inline on the current thread.
- `pool.sharedMemory`: whether a `SharedArrayBuffer` can be created here; in a browser, only on cross-origin isolated pages.
- `pool.size`: the most threads at once.

### `pool`

The shared pool `offload` uses, one per process or page.

### `Thread<P>`

The last argument of every job call: the thread the export runs for, which on Cloudflare Workers is the current one. `progress(value)` reports to the caller, `transfer(...buffers)` moves buffers in the result back instead of copying them, and `signal` aborts when an inline job is cancelled.

### `Progress<T>`

An async iterable of a job's progress values, which ends when the job settles. Values queue until read.

### `ThreadError`

The failure of every result, with a `code`: `aborted` (the signal fired), `crashed` (the thread died), `failed` (the module did not load, has no such export, the export threw, or a value could not be cloned; the job's error is the `cause`) or `closed` (the pool closed).

## Runtimes

The package picks its implementation through `package.json` `imports` conditions: `worker_threads` on Node, the Web Worker API on Bun and in browsers, and inline calls on Cloudflare Workers, so a Worker bundle contains no `node:` import. Threads start from a `blob:` URL in browsers, which needs `worker-src blob:` in a page's Content Security Policy.

## Benchmarks

Warm round trips and a burst of short jobs against piscina and tinypool, each with four threads. The cases are in `bench/cases.ts`.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.2 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.2                             | @sdxc/threads | piscina 5.4.0 | tinypool 2.2.0 |
| ------------------------------------- | ------------: | ------------: | -------------: |
| round trip, no data                   |   0.03 (0.09) |   0.01 (0.09) |    0.02 (0.15) |
| round trip, 1200×630 RGBA copied      |    2.5 (11.5) |     2.0 (7.0) |      2.1 (6.2) |
| round trip, 1200×630 RGBA transferred |    0.49 (3.8) |    0.63 (6.1) |     0.64 (5.3) |
| 64 jobs of 0.5 ms on 4 threads        |   11.8 (52.8) |   10.4 (43.8) |     9.4 (31.3) |

| Node 26.15.0                          | @sdxc/threads | piscina 5.4.0 | tinypool 2.2.0 |
| ------------------------------------- | ------------: | ------------: | -------------: |
| round trip, no data                   |   0.03 (0.10) |   0.02 (0.11) |    0.02 (0.04) |
| round trip, 1200×630 RGBA copied      |    0.70 (1.8) |     1.3 (4.1) |      1.2 (4.2) |
| round trip, 1200×630 RGBA transferred |   0.02 (0.07) |   0.03 (0.05) |    0.03 (0.06) |
| 64 jobs of 0.5 ms on 4 threads        |    9.6 (15.3) |    9.3 (12.6) |    10.0 (15.4) |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/threads": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
