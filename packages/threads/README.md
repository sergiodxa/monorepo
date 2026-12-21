# @sdxc/threads

A warm worker pool that runs typed tasks off the main thread on Node, Bun and browsers, and inline on Cloudflare Workers.

## Installation

```sh
npm add @sdxc/threads
```

## Usage

Declare every task in one contract, write each handler in a file of its own, map the handlers on a runner, and offload a task by its declaration. Arguments, results and progress are typed from the contract.

```typescript
// tasks/index.ts
import { task, tasks } from "@sdxc/threads";

export default tasks({
	images: {
		resize: task<(pixels: Uint8ClampedArray, width: number) => Uint8ClampedArray>(),
	},
});
```

```typescript
// tasks/images/resize.ts
import { createTask } from "@sdxc/threads";

import taskset from "../index.js";

export default createTask(import.meta.url, taskset.images.resize, (pixels, width, thread) => {
	let output = shrink(pixels, width);
	thread.transfer(output.buffer);
	return output;
});
```

```typescript
// initializers/threads.ts
import { createThreads, lazy } from "@sdxc/threads";

import taskset from "../tasks/index.js";

export const threads = createThreads({ tasks: taskset });

threads.map(
	taskset.images.resize,
	lazy(() => import("../tasks/images/resize.js")),
);
```

```typescript
import { isFailure } from "@sdxc/result";

let result = await threads.offload(taskset.images.resize, {
	args: [pixels, 420],
	transfer: [pixels.buffer],
});
if (isFailure(result)) console.error(result.error.code, result.error.cause);
else draw(result.data);
```

A handler file passes its own `import.meta.url` to `createTask`: that is the file a thread imports to run it.

`lazy()` loads the file on the task's first offload. A bundler splits each lazily imported file into a chunk of its own, so a thread loads only that handler and what it imports.

Cancel with a signal: a queued task is dropped, and a running one has its thread terminated and replaced.

```typescript
let result = await threads.offload(taskset.scenes.render, {
	args: [scene],
	signal: AbortSignal.timeout(2_000),
});
```

Report progress from a running task, and share memory with it. The progress type is the declaration's second type parameter:

```typescript
// tasks/index.ts
export default tasks({
	images: {
		decode: task<(bytes: Uint8Array, rows: SharedArrayBuffer) => void, number>(),
	},
});
```

```typescript
// tasks/images/decode.ts
export default createTask(import.meta.url, taskset.images.decode, (bytes, rows, thread) => {
	let view = new Uint8ClampedArray(rows);
	for (let row = 0; row < height; row++) {
		decodeRow(bytes, row, view);
		thread.progress(row + 1);
	}
});
```

```typescript
import { Progress } from "@sdxc/threads";

let progress = new Progress<number>();
let rows = new SharedArrayBuffer(width * height * 4);
let done = threads.offload(taskset.images.decode, { args: [bytes, rows], progress });
for await (let ready of progress) paint(rows, ready);
await done;
```

## API

### `tasks(definition)`

The contract: tasks from `task()`, nested in groups as deep as you like. It names each task by its dotted path (`images.resize`), which runners map and threads look handlers up by, and holds no task code, so importing it loads nothing heavy.

### `task<Signature, Progress = never>()`

Declares one task by what a caller passes and gets back, such as `task<(markdown: string) => string>()`, and optionally what its handler reports through `thread.progress()`.

### `createTask(url, declaration, run)`

The handler for `declaration`, exported as the file's default; a file may also export several handlers by name, each found by its task's name.

- `url`: the file's `import.meta.url`
- `run`: receives the task's arguments followed by a `Thread`, its parameters and return value checked against the contract

### `lazy(() => import("./handler.js"))`

Defers loading a handler file until its task is first offloaded. The load happens once per runner and is shared; a load that fails is retried on the next offload.

### `createThreads({ tasks, pool? })`

The runner for a contract, on the shared pool unless given another.

#### `threads.map(declaration, handler)`

Attaches a handler, or a `lazy()` one, to a task, and returns the runner for chaining. Mapping a task again replaces its handler.

#### `threads.offload(declaration, options?)`

Runs the task's handler on a warm thread, or on the current one on Cloudflare Workers, and resolves to its value. It never rejects: every problem is a `ThreadError` in the result.

Arguments and results are structured-cloned unless transferred. `options` may be left out only when the task takes no arguments.

- `options.args`: the task's arguments, typed from its signature.
- `options.signal`: drops the task while queued, or terminates its thread while running (the pool starts a replacement); the result is an `aborted` error with the signal's reason as `cause`.
- `options.transfer`: buffers in `args` to move instead of copy; they detach on the caller's side.
- `options.progress`: a `Progress` of the task's progress type that receives every `thread.progress()` value.

#### `threads.tasks`, `threads.pool`

The contract the runner was created with, and the pool it runs on.

### `Pool`

A set of warm threads that runners share, each running one task at a time, with a queue in front. Threads start on demand, keep a process alive only while they work, and a thread that crashes or is terminated is replaced.

#### `new Pool(options?: Pool.Options)`

- `options.size`: the most threads at once. Default `min(4, cores - 1)`, and at least `1`.

#### `pool.close(): void`

Terminates every thread; running and queued tasks resolve to a `closed` error, and a later offload starts threads again.

#### `pool.size`, `pool.threaded`, `pool.sharedMemory`

The most threads at once; whether tasks run on threads, `false` on Cloudflare Workers, where they run inline on the current thread; and whether a `SharedArrayBuffer` can be created here, which in a browser holds only on cross-origin isolated pages.

### `Thread<P>`

The last argument of every handler: the thread the task runs for, which on Cloudflare Workers is the current one.

- `thread.progress(value: P)`: sends `value` to the caller's `Progress`; ignored when the caller passed none.
- `thread.transfer(...buffers: Transferable[])`: moves these buffers back with the result instead of copying them. The handler must not touch them afterwards.
- `thread.signal`: aborts with the caller's reason when the task runs inline and the caller gives up; on a thread the task is terminated instead.

### `Progress<T>`

`new Progress<T>()` is an async iterable of one task's progress values, which ends when the task settles. Values queue until read; values reported on a thread arrive structured-cloned.

### `ThreadError`

The failure of every result, with a `code`, and the handler's own error, the crash or the signal's reason as `cause`. `new ThreadError(code, message, options?)` builds one.

| Code      | When                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------- |
| `aborted` | The caller's signal fired, before or while the task ran                                           |
| `crashed` | The thread died while running the task                                                            |
| `failed`  | The task has no handler, its file did not load, the handler threw, or a value could not be cloned |
| `closed`  | The pool closed before the task finished                                                          |

### Types

- `TaskDeclaration<Signature, Progress>`, with `TaskDeclaration.Args<D>`, `TaskDeclaration.Value<D>` and `TaskDeclaration.ProgressOf<D>` to read a task's types.
- `TaskHandler<D>`, `TaskFunction<D>`, `Lazy<Target>`, `TaskGroup`, `TaskSignature`.
- `Threads.Options<T>`, `Threads.OffloadOptions<D>`, `Pool.Options`.
- `ThreadError.Code`: `"aborted" | "crashed" | "failed" | "closed"`.

### Runtimes

The package picks its implementation through `package.json` `imports` conditions, so a Worker bundle contains no `node:` import:

- `worker_threads` on Node and Bun
- the Web Worker API in browsers, starting threads from a `blob:` URL, which needs `worker-src blob:` in a page's Content Security Policy
- inline calls on Cloudflare Workers

Each handler file is also imported once on the calling thread, where the runner reads its URL, so keep heavy setup inside the handler rather than at the file's top level.

## Pattern: Render a Social Card on a Thread

Drawing and encoding a 1200×630 card takes long enough to stall other requests, so the handler does both on a thread. It already runs on one, so it renders the canvas with `thread: false`. It answers the PNG as a `Blob`, which a `Response` sends as is, and loads the font once per thread, on its first run.

```typescript
// tasks/index.ts
import { task, tasks } from "@sdxc/threads";

export default tasks({
	cards: { render: task<(title: string) => Blob>() },
});
```

```typescript
import { readFile } from "node:fs/promises";

// tasks/cards/render.ts
import type { Font } from "@sdxc/font";

import { parseFont } from "@sdxc/font";
import { encode } from "@sdxc/png/encode";
import { Canvas, color } from "@sdxc/raster";
import { unwrap } from "@sdxc/result";
import { createTask } from "@sdxc/threads";

import taskset from "../index.js";

let font: Font | undefined;

export default createTask(import.meta.url, taskset.cards.render, async (title) => {
	font ??= unwrap(parseFont(await readFile(new URL("./Inter.ttf", import.meta.url))));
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
	let image = unwrap(await canvas.render({ thread: false }));
	return unwrap(await encode(image).blob());
});
```

```typescript
// threads.ts
import { createThreads, lazy } from "@sdxc/threads";

import taskset from "./tasks/index.js";

export const threads = createThreads({ tasks: taskset }).map(
	taskset.cards.render,
	lazy(() => import("./tasks/cards/render.js")),
);
```

```typescript
// card.ts
import { isFailure } from "@sdxc/result";

import taskset from "./tasks/index.js";
import { threads } from "./threads.js";

export async function socialCard(request: Request): Promise<Response> {
	let title = new URL(request.url).searchParams.get("title") ?? "Untitled";
	let card = await threads.offload(taskset.cards.render, { args: [title] });
	if (isFailure(card)) return new Response(card.error.message, { status: 500 });
	return new Response(card.data, { headers: { "content-type": "image/png" } });
}
```

## Pattern: Render Markdown Off the Request Thread

A long document holds the event loop for as long as it takes to parse. On a thread, other requests keep flowing while it renders, and a document the parser rejects comes back as a `failed` error.

```typescript
// tasks/index.ts
import { task, tasks } from "@sdxc/threads";

export default tasks({
	markdown: { render: task<(source: string) => string>() },
});
```

```typescript
// tasks/markdown/render.ts
import { Markdown } from "@sdxc/markdown";
import { toHTML } from "@sdxc/markdown/html";
import { unwrap } from "@sdxc/result";
import { createTask } from "@sdxc/threads";

import taskset from "../index.js";

export default createTask(import.meta.url, taskset.markdown.render, (source) => {
	let { document } = unwrap(Markdown.parse(source));
	return toHTML(document);
});
```

```typescript
// threads.ts
import { createThreads, lazy } from "@sdxc/threads";

import taskset from "./tasks/index.js";

export const threads = createThreads({ tasks: taskset }).map(
	taskset.markdown.render,
	lazy(() => import("./tasks/markdown/render.js")),
);
```

```typescript
// preview.ts
import { isFailure } from "@sdxc/result";

import taskset from "./tasks/index.js";
import { threads } from "./threads.js";

export async function preview(request: Request): Promise<Response> {
	let html = await threads.offload(taskset.markdown.render, { args: [await request.text()] });
	if (isFailure(html)) {
		let status = html.error.code === "failed" ? 422 : 503;
		return new Response(html.error.message, { status });
	}
	return new Response(html.data, { headers: { "content-type": "text/html; charset=utf-8" } });
}
```

## Pattern: Fingerprint Images to Find Duplicates

Decoding and hashing a photo is pure computation, the work a thread is for. The handler computes a difference hash, which survives resizing and recompression, and the upload's bytes move to the thread instead of being copied.

```typescript
// tasks/index.ts
import { task, tasks } from "@sdxc/threads";

export default tasks({
	images: { fingerprint: task<(file: Uint8Array) => bigint>() },
});
```

```typescript
// tasks/images/fingerprint.ts
import { Images } from "@sdxc/image";
import { resize } from "@sdxc/image/resize";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { unwrap } from "@sdxc/result";
import { createTask } from "@sdxc/threads";
import { webp } from "@sdxc/webp";

import taskset from "../index.js";

const IMAGES = new Images([png, jpeg, webp]);

/** 64 bits, each set when a pixel of a 9 × 8 gray thumbnail is brighter than its right neighbour. */
export default createTask(import.meta.url, taskset.images.fingerprint, async (file) => {
	let decoded = IMAGES.decode(file);
	let { data } = unwrap(await resize(decoded, { width: 9, height: 8, fit: "fill" }).image());
	let gray = (index: number) =>
		data[index * 4]! * 0.299 + data[index * 4 + 1]! * 0.587 + data[index * 4 + 2]! * 0.114;
	let hash = 0n;
	for (let y = 0; y < 8; y++) {
		for (let x = 0; x < 8; x++) {
			hash = (hash << 1n) | (gray(y * 9 + x) > gray(y * 9 + x + 1) ? 1n : 0n);
		}
	}
	return hash;
});
```

```typescript
// threads.ts
import { createThreads, lazy } from "@sdxc/threads";

import taskset from "./tasks/index.js";

export const threads = createThreads({ tasks: taskset }).map(
	taskset.images.fingerprint,
	lazy(() => import("./tasks/images/fingerprint.js")),
);
```

```typescript
// duplicates.ts
import { isFailure } from "@sdxc/result";

import taskset from "./tasks/index.js";
import { threads } from "./threads.js";

/** How many of the 64 bits differ; under about 10, two images look alike. */
function distance(a: bigint, b: bigint): number {
	let bits = a ^ b;
	let count = 0;
	for (; bits; bits &= bits - 1n) count++;
	return count;
}

export async function findDuplicate(upload: Uint8Array, known: Map<string, bigint>) {
	let fingerprint = await threads.offload(taskset.images.fingerprint, {
		args: [upload],
		transfer: [upload.buffer],
	});
	if (isFailure(fingerprint)) return fingerprint;
	for (let [id, other] of known) {
		if (distance(fingerprint.data, other) < 10) return { duplicateOf: id };
	}
	return { duplicateOf: null, fingerprint: fingerprint.data };
}
```

## Pattern: Run a Batch on a Bounded Pool

A runner given its own `Pool` caps how many tasks run at once, and the rest wait in its queue. Offload the whole batch, wait for every result, and report the failures together instead of stopping at the first.

```typescript
// tasks/index.ts
import { task, tasks } from "@sdxc/threads";

export default tasks({
	markdown: { render: task<(source: string) => string>() },
});
```

```typescript
// tasks/markdown/render.ts
import { Markdown } from "@sdxc/markdown";
import { toHTML } from "@sdxc/markdown/html";
import { unwrap } from "@sdxc/result";
import { createTask } from "@sdxc/threads";

import taskset from "../index.js";

export default createTask(import.meta.url, taskset.markdown.render, (source) => {
	let { document } = unwrap(Markdown.parse(source));
	return toHTML(document);
});
```

```typescript
// threads.ts
import { createThreads, lazy, Pool } from "@sdxc/threads";

import taskset from "./tasks/index.js";

/** Two threads for the build, so the machine keeps cores free for everything else. */
export const threads = createThreads({ tasks: taskset, pool: new Pool({ size: 2 }) }).map(
	taskset.markdown.render,
	lazy(() => import("./tasks/markdown/render.js")),
);
```

```typescript
// build.ts
import { isFailure } from "@sdxc/result";

import taskset from "./tasks/index.js";
import { threads } from "./threads.js";

export async function buildPages(sources: Map<string, string>) {
	let entries = [...sources];
	let results = await Promise.all(
		entries.map(([, source]) => threads.offload(taskset.markdown.render, { args: [source] })),
	);

	let pages = new Map<string, string>();
	let failures: string[] = [];
	results.forEach((result, index) => {
		let [path] = entries[index]!;
		if (isFailure(result)) failures.push(`${path}: ${result.error.message}`);
		else pages.set(path, result.data);
	});
	threads.pool.close();
	return { pages, failures };
}
```

## Pattern: Cancel When the Client Disconnects

Pass the request's signal, so a client that goes away frees the thread: a queued task never starts, and a running one has its thread terminated and replaced. Combine it with a timeout to bound the work either way.

```typescript
// tasks/index.ts
import { task, tasks } from "@sdxc/threads";

export default tasks({
	reports: { build: task<(rows: number) => string>() },
});
```

```typescript
// tasks/reports/build.ts
import { createTask } from "@sdxc/threads";

import taskset from "../index.js";

export default createTask(import.meta.url, taskset.reports.build, (rows) => {
	let lines = ["day,visits"];
	for (let day = 1; day <= rows; day++) lines.push(`${day},${Math.round(Math.random() * 1000)}`);
	return lines.join("\n");
});
```

```typescript
// threads.ts
import { createThreads, lazy } from "@sdxc/threads";

import taskset from "./tasks/index.js";

export const threads = createThreads({ tasks: taskset }).map(
	taskset.reports.build,
	lazy(() => import("./tasks/reports/build.js")),
);
```

```typescript
// report.ts
import { isFailure } from "@sdxc/result";

import taskset from "./tasks/index.js";
import { threads } from "./threads.js";

export async function report(request: Request): Promise<Response> {
	let signal = AbortSignal.any([request.signal, AbortSignal.timeout(5_000)]);
	let result = await threads.offload(taskset.reports.build, { args: [365], signal });
	if (isFailure(result)) {
		if (result.error.code === "aborted") return new Response(null, { status: 503 });
		return new Response(result.error.message, { status: 500 });
	}
	return new Response(result.data, { headers: { "content-type": "text/csv" } });
}
```

## Pattern: Stream Progress to the Browser

A handler reports how far it got through `thread.progress`, and the caller turns each value into a server-sent event while the task runs. Iteration ends when the task settles.

```typescript
// tasks/index.ts
import { task, tasks } from "@sdxc/threads";

export default tasks({
	rows: { validate: task<(rows: string[][]) => number, number>() },
});
```

```typescript
// tasks/rows/validate.ts
import { createTask } from "@sdxc/threads";

import taskset from "../index.js";

/** Counts the rows whose second column is a valid email, reporting the fraction done every 1,000 rows. */
export default createTask(import.meta.url, taskset.rows.validate, (rows, thread) => {
	let valid = 0;
	for (let [index, row] of rows.entries()) {
		if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(row[1] ?? "")) valid++;
		if (index % 1_000 === 0) thread.progress(index / rows.length);
	}
	return valid;
});
```

```typescript
// threads.ts
import { createThreads, lazy } from "@sdxc/threads";

import taskset from "./tasks/index.js";

export const threads = createThreads({ tasks: taskset }).map(
	taskset.rows.validate,
	lazy(() => import("./tasks/rows/validate.js")),
);
```

```typescript
// validate.ts
import { isFailure } from "@sdxc/result";
import { Progress } from "@sdxc/threads";

import taskset from "./tasks/index.js";
import { threads } from "./threads.js";

export function validateWithProgress(rows: string[][]): Response {
	let progress = new Progress<number>();
	let done = threads.offload(taskset.rows.validate, { args: [rows], progress });
	let encoder = new TextEncoder();
	let body = new ReadableStream<Uint8Array>({
		async start(controller) {
			for await (let fraction of progress) {
				controller.enqueue(encoder.encode(`event: progress\ndata: ${fraction}\n\n`));
			}
			let result = await done;
			let data = isFailure(result) ? result.error.code : String(result.data);
			controller.enqueue(encoder.encode(`event: done\ndata: ${data}\n\n`));
			controller.close();
		},
	});
	return new Response(body, { headers: { "content-type": "text/event-stream" } });
}
```

## Pattern: The Same Code on Cloudflare Workers

Workers have no threads, so the runner calls the handler on the current one, and the `lazy()` imports include each handler file in the Worker bundle. Inline, `thread.signal` aborts when the caller's signal does, so a handler that checks it between steps stops early.

```typescript
// tasks/index.ts
import { task, tasks } from "@sdxc/threads";

export default tasks({
	search: { rank: task<(query: string, documents: string[]) => string[]>() },
});
```

```typescript
// tasks/search/rank.ts
import { createTask } from "@sdxc/threads";

import taskset from "../index.js";

export default createTask(import.meta.url, taskset.search.rank, (query, documents, thread) => {
	let terms = query.toLowerCase().split(/\s+/).filter(Boolean);
	let scored: [number, string][] = [];
	for (let document of documents) {
		thread.signal.throwIfAborted();
		let text = document.toLowerCase();
		let score = terms.reduce((sum, term) => sum + text.split(term).length - 1, 0);
		if (score > 0) scored.push([score, document]);
	}
	return scored
		.sort((a, b) => b[0] - a[0])
		.slice(0, 10)
		.map(([, document]) => document);
});
```

```typescript
// threads.ts
import { createThreads, lazy } from "@sdxc/threads";

import taskset from "./tasks/index.js";

export const threads = createThreads({ tasks: taskset }).map(
	taskset.search.rank,
	lazy(() => import("./tasks/search/rank.js")),
);
```

```typescript
// worker.ts
import { isFailure } from "@sdxc/result";

import taskset from "./tasks/index.js";
import { threads } from "./threads.js";

export default {
	async fetch(request: Request): Promise<Response> {
		let { query, documents } = (await request.json()) as { query: string; documents: string[] };
		let ranked = await threads.offload(taskset.search.rank, {
			args: [query, documents],
			signal: request.signal,
		});
		if (isFailure(ranked)) return new Response(ranked.error.message, { status: 500 });
		return Response.json(ranked.data);
	},
};
```

## Performance

Warm round trips and a burst of short jobs against piscina and tinypool, each with four threads. The cases are in `bench/cases.ts`.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                             | @sdxc/threads | piscina 5.4.0 | tinypool 2.2.0 |
| ------------------------------------- | ------------: | ------------: | -------------: |
| round trip, no data                   |   0.01 (0.01) |   0.01 (0.01) |    0.01 (0.01) |
| round trip, 1200×630 RGBA copied      |   0.47 (0.80) |   0.48 (0.88) |    0.48 (0.82) |
| round trip, 1200×630 RGBA transferred |   0.13 (0.45) |   0.13 (0.51) |    0.13 (0.48) |
| 64 jobs of 0.5 ms on 4 threads        |     8.3 (8.4) |     8.3 (8.4) |      8.3 (8.4) |

| Node 26.15.0                          | @sdxc/threads | piscina 5.4.0 | tinypool 2.2.0 |
| ------------------------------------- | ------------: | ------------: | -------------: |
| round trip, no data                   |   0.01 (0.01) |   0.01 (0.01) |    0.01 (0.01) |
| round trip, 1200×630 RGBA copied      |   0.31 (0.61) |    0.56 (1.1) |     0.51 (1.1) |
| round trip, 1200×630 RGBA transferred |   0.01 (0.01) |   0.01 (0.01) |    0.01 (0.01) |
| 64 jobs of 0.5 ms on 4 threads        |     8.3 (8.4) |     8.4 (8.8) |      8.4 (8.5) |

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
