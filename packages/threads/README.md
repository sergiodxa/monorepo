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

A handler file passes its own `import.meta.url` to `createTask`: that is the file a thread imports to run it. `lazy()` loads the file on the task's first offload, and a bundler splits each lazily imported file into a chunk of its own, so a thread loads only that handler and what it imports.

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

The handler for `declaration`. `url` is the file's `import.meta.url`; `run` receives the task's arguments followed by a `Thread`, and its parameters and return value are checked against the contract. Export it as the file's default. A file may also export several handlers by name, each found by its task's name.

### `lazy(() => import("./handler.js"))`

Defers loading a handler file until its task is first offloaded. The load happens once per runner and is shared; a load that fails is retried on the next offload.

### `createThreads({ tasks, pool? })`

The runner for a contract, on the shared pool unless given another.

#### `threads.map(declaration, handler)`

Attaches a handler, or a `lazy()` one, to a task, and returns the runner for chaining. Mapping a task again replaces its handler.

#### `threads.offload(declaration, options?)`

Runs the task's handler on a warm thread and resolves to its value. On Cloudflare Workers it runs on the current thread instead. It never rejects: every problem is a `ThreadError` in the result. Arguments and results are structured-cloned unless transferred. `options` may be left out only when the task takes no arguments.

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

The package picks its implementation through `package.json` `imports` conditions: `worker_threads` on Node and Bun, the Web Worker API in browsers, and inline calls on Cloudflare Workers, so a Worker bundle contains no `node:` import. Threads start from a `blob:` URL in browsers, which needs `worker-src blob:` in a page's Content Security Policy.

Each handler file is also imported once on the calling thread, where the runner reads its URL, so keep heavy setup inside the handler rather than at the file's top level.

## Pattern: Render A Social Card On A Worker

Drawing and encoding a 1200×630 card takes long enough to stall other requests, so the handler does both on a thread and transfers the PNG back. The font loads once per thread, on the handler's first run.

```typescript
// tasks/index.ts
import { task, tasks } from "@sdxc/threads";

export default tasks({
	cards: { render: task<(title: string) => Uint8Array>() },
});
```

```typescript
// tasks/cards/render.ts
import { readFile } from "node:fs/promises";

import { parseFont } from "@sdxc/font";
import type { Font } from "@sdxc/font";
import { encode } from "@sdxc/png/encode";
import { Canvas, color } from "@sdxc/raster";
import { unwrap } from "@sdxc/result";
import { createTask } from "@sdxc/threads";

import taskset from "../index.js";

let font: Font | undefined;

export default createTask(import.meta.url, taskset.cards.render, async (title, thread) => {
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
	let file = unwrap(await encode(canvas.toImage()).bytes());
	thread.transfer(file.buffer);
	return file;
});
```

```typescript
import { isFailure } from "@sdxc/result";

export async function socialCard(request: Request): Promise<Response> {
	let title = new URL(request.url).searchParams.get("title") ?? "Untitled";
	let card = await threads.offload(taskset.cards.render, { args: [title] });
	if (isFailure(card)) return new Response(card.error.message, { status: 500 });
	return new Response(card.data, { headers: { "content-type": "image/png" } });
}
```

## Pattern: Cancel When The Client Disconnects

Pass the request's signal, so a client that goes away frees the thread: a queued task never starts, and a running one has its thread terminated and replaced. Combine it with a timeout to bound the work either way.

```typescript
import { isFailure } from "@sdxc/result";

export async function report(request: Request): Promise<Response> {
	let signal = AbortSignal.any([request.signal, AbortSignal.timeout(5_000)]);
	let result = await threads.offload(taskset.reports.build, { signal });
	if (isFailure(result)) {
		if (result.error.code === "aborted") return new Response(null, { status: 503 });
		return new Response(result.error.message, { status: 500 });
	}
	return new Response(result.data, { headers: { "content-type": "text/csv" } });
}
```

## Pattern: Stream Progress To The Browser

A handler reports how far it got through `thread.progress`, and the caller turns each value into a server-sent event while the task runs. Iteration ends when the task settles.

```typescript
// tasks/index.ts
export default tasks({
	rows: { import: task<(rows: string[][]) => number, number>() },
});
```

```typescript
// tasks/rows/import.ts
export default createTask(import.meta.url, taskset.rows.import, (rows, thread) => {
	for (let index = 0; index < rows.length; index++) {
		saveRow(rows[index]);
		if (index % 100 === 0) thread.progress(index / rows.length);
	}
	return rows.length;
});
```

```typescript
import { Progress } from "@sdxc/threads";

export function importWithProgress(rows: string[][]): Response {
	let progress = new Progress<number>();
	let done = threads.offload(taskset.rows.import, { args: [rows], progress });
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

Workers have no threads, so the runner calls the handler on the current one. The `lazy()` imports in the initializer are what include each handler file in the Worker bundle, so the same contract, handlers and calls work unchanged on Node, Bun, browsers and Workers.

```typescript
import { isFailure } from "@sdxc/result";

export default {
	async fetch(request: Request): Promise<Response> {
		let html = await threads.offload(taskset.markdown.render, {
			args: [await request.text()],
			signal: request.signal,
		});
		if (isFailure(html)) return new Response(html.error.message, { status: 500 });
		return new Response(html.data, { headers: { "content-type": "text/html" } });
	},
};
```

Inline, `thread.signal` aborts when the caller's signal does, so a long handler that checks `thread.signal.aborted` between steps stops early.

## Performance

Warm round trips and a burst of short jobs against piscina and tinypool, each with four threads. The cases are in `bench/cases.ts`.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                             | @sdxc/threads | piscina 5.4.0 | tinypool 2.2.0 |
| ------------------------------------- | ------------: | ------------: | -------------: |
| round trip, no data                   |   0.02 (0.03) |   0.02 (0.03) |    0.02 (0.03) |
| round trip, 1200×630 RGBA copied      |    0.62 (1.2) |    0.61 (1.3) |     0.60 (1.2) |
| round trip, 1200×630 RGBA transferred |   0.11 (0.56) |   0.15 (0.73) |    0.13 (0.63) |
| 64 jobs of 0.5 ms on 4 threads        |    8.6 (10.1) |     8.5 (9.4) |     8.6 (10.0) |

| Node 26.15.0                          | @sdxc/threads | piscina 5.4.0 | tinypool 2.2.0 |
| ------------------------------------- | ------------: | ------------: | -------------: |
| round trip, no data                   |   0.01 (0.02) |   0.02 (0.03) |    0.01 (0.03) |
| round trip, 1200×630 RGBA copied      |   0.35 (0.78) |    0.61 (1.3) |     0.58 (1.3) |
| round trip, 1200×630 RGBA transferred |   0.01 (0.03) |   0.01 (0.03) |    0.03 (0.03) |
| 64 jobs of 0.5 ms on 4 threads        |    8.6 (10.6) |    8.7 (10.9) |      8.5 (9.0) |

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
