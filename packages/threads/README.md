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

- `options.signal`: drops the job while queued, or terminates its thread while running (the pool starts a replacement); the result is an `aborted` error with the signal's reason as `cause`.
- `options.transfer`: buffers in `args` to move instead of copy; they detach on the caller's side.
- `options.progress`: a `Progress` that receives every `thread.progress()` value.
- `options.load`: imports the module where jobs run inline. On Cloudflare Workers, pass `() => import("./job.js")` so the bundler includes the module.

### `Pool`

A set of warm threads, each running one job at a time, with a queue in front. Threads start on demand, keep a process alive only while they work, and a thread that crashes or is terminated is replaced.

#### `new Pool(options?: Pool.Options)`

- `options.size`: the most threads at once. Default `min(4, cores - 1)`, and at least `1`.

#### `pool.offload<T>(module, name, args?, options?): Promise<Result<T, ThreadError>>`

As `offload`, on this pool.

#### `pool.close(): void`

Terminates every thread; running and queued jobs resolve to a `closed` error, and a later `offload` starts threads again.

#### `pool.size`, `pool.threaded`, `pool.sharedMemory`

The most threads at once; whether jobs run on threads, `false` on Cloudflare Workers, where they run inline on the current thread; and whether a `SharedArrayBuffer` can be created here, which in a browser holds only on cross-origin isolated pages.

### `pool`

The shared `Pool` that `offload` uses, one per process or page, sized by default. Its threads start on its first job.

### `Thread<P>`

The last argument of every job call: the thread the export runs for, which on Cloudflare Workers is the current one. Job modules import only this type, so they load on a thread with nothing else from the package.

- `thread.progress(value: P)`: sends `value` to the caller's `Progress`; ignored when the caller passed none.
- `thread.transfer(...buffers: Transferable[])`: moves these buffers back with the result instead of copying them. The job must not touch them afterwards.
- `thread.signal`: aborts with the caller's reason when the job runs inline and the caller gives up; on a thread the job is terminated instead.

### `Progress<T>`

`new Progress<T>()` is an async iterable of one job's progress values, which ends when the job settles. Values queue until read; values reported on a thread arrive structured-cloned.

### `ThreadError`

The failure of every result, with a `code`, and the job's own error, the crash or the signal's reason as `cause`. `new ThreadError(code, message, options?)` builds one.

| Code      | When                                                                                          |
| --------- | --------------------------------------------------------------------------------------------- |
| `aborted` | The caller's signal fired, before or while the job ran                                        |
| `crashed` | The thread died while running the job                                                         |
| `failed`  | The module did not load, has no such export, the export threw, or a value could not be cloned |
| `closed`  | The pool closed before the job finished                                                       |

### Types

- `Pool.Options`: `{ size?: number }`.
- `Pool.OffloadOptions`: `{ signal?, transfer?, progress?, load? }`, as `offload` lists them.
- `ThreadError.Code`: `"aborted" | "crashed" | "failed" | "closed"`.

### Runtimes

The package picks its implementation through `package.json` `imports` conditions: `worker_threads` on Node, the Web Worker API on Bun and in browsers, and inline calls on Cloudflare Workers, so a Worker bundle contains no `node:` import. Threads start from a `blob:` URL in browsers, which needs `worker-src blob:` in a page's Content Security Policy.

## Pattern: Render A Social Card On A Worker

Drawing and encoding a 1200×630 card takes long enough to stall other requests, so the job module does both on a thread and transfers the PNG back. The font loads once per thread, when the module first imports.

```typescript
// card-job.ts
import { readFile } from "node:fs/promises";

import { parseFont } from "@sdxc/font";
import { encode } from "@sdxc/png/encode";
import { Canvas, color } from "@sdxc/raster";
import { unwrap } from "@sdxc/result";
import type { Thread } from "@sdxc/threads";

let font = unwrap(parseFont(await readFile(new URL("./Inter.ttf", import.meta.url))));

export async function renderCard(title: string, thread: Thread) {
	let canvas = new Canvas(1200, 630);
	canvas.fillRect(0, 0, 1200, 630, color("#0b0c10"));
	canvas.text(title, {
		font,
		size: 76,
		minSize: 52,
		maxLines: 2,
		maxWidth: 1000,
		x: 600,
		y: 260,
		align: "center",
		paint: color("#f4f4f6"),
	});
	let file = unwrap(await encode(canvas.toImage()).bytes());
	thread.transfer(file.buffer);
	return file;
}
```

```typescript
import { isFailure } from "@sdxc/result";
import { offload } from "@sdxc/threads";

let CARD_JOB = new URL("./card-job.js", import.meta.url);

export async function socialCard(request: Request): Promise<Response> {
	let title = new URL(request.url).searchParams.get("title") ?? "Untitled";
	let card = await offload<Uint8Array>(CARD_JOB, "renderCard", [title]);
	if (isFailure(card)) return new Response(card.error.message, { status: 500 });
	return new Response(card.data, { headers: { "content-type": "image/png" } });
}
```

## Pattern: Cancel When The Client Disconnects

Pass the request's signal, so a client that goes away frees the thread: a queued job never starts, and a running one has its thread terminated and replaced. Combine it with a timeout to bound the work either way.

```typescript
import { isFailure } from "@sdxc/result";
import { offload } from "@sdxc/threads";

export async function report(request: Request): Promise<Response> {
	let signal = AbortSignal.any([request.signal, AbortSignal.timeout(5_000)]);
	let result = await offload<string>(new URL("./report-job.js", import.meta.url), "build", [], {
		signal,
	});
	if (isFailure(result)) {
		if (result.error.code === "aborted") return new Response(null, { status: 503 });
		return new Response(result.error.message, { status: 500 });
	}
	return new Response(result.data, { headers: { "content-type": "text/csv" } });
}
```

## Pattern: Stream Progress To The Browser

A job reports how far it got through `thread.progress`, and the caller turns each value into a server-sent event while the job runs. Iteration ends when the job settles.

```typescript
// import-job.ts
import type { Thread } from "@sdxc/threads";

export function importRows(rows: string[][], thread: Thread<number>) {
	for (let index = 0; index < rows.length; index++) {
		saveRow(rows[index]);
		if (index % 100 === 0) thread.progress(index / rows.length);
	}
	return rows.length;
}
```

```typescript
import { offload, Progress } from "@sdxc/threads";

export function importWithProgress(rows: string[][]): Response {
	let progress = new Progress<number>();
	let done = offload<number>(new URL("./import-job.js", import.meta.url), "importRows", [rows], {
		progress,
	});
	let encoder = new TextEncoder();
	let body = new ReadableStream<Uint8Array>({
		async start(controller) {
			for await (let fraction of progress) {
				controller.enqueue(encoder.encode(`event: progress\ndata: ${fraction}\n\n`));
			}
			let result = await done;
			controller.enqueue(encoder.encode(`event: done\ndata: ${result.status}\n\n`));
			controller.close();
		},
	});
	return new Response(body, { headers: { "content-type": "text/event-stream" } });
}
```

## Pattern: The Same Code On Cloudflare Workers

Workers have no threads, so the pool runs the export inline on the current one. A bundler includes only modules it sees imported, so pass `load` with a static `import()`; the module URL still names the job for messages, and Node, Bun and browsers keep using threads.

```typescript
import { isFailure } from "@sdxc/result";
import { offload } from "@sdxc/threads";

export default {
	async fetch(request: Request): Promise<Response> {
		let html = await offload<string>(
			new URL("./markdown-job.js", import.meta.url),
			"renderMarkdown",
			[await request.text()],
			{ load: () => import("./markdown-job.js"), signal: request.signal },
		);
		if (isFailure(html)) return new Response(html.error.message, { status: 500 });
		return new Response(html.data, { headers: { "content-type": "text/html" } });
	},
};
```

Inline, `thread.signal` aborts when the caller's signal does, so a long job that checks `thread.signal.aborted` between steps stops early.

## Performance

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
