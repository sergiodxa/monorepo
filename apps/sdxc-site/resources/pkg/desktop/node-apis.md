---
title: Node APIs in a desktop app
description: Use npm packages that import Node built-ins in the server bundle, run command-line tools, open TCP and UDP sockets, read the environment and the Mac's facts, and make SQLite changes that roll back together.
section:
    title: Desktop apps
    order: 4.8
order: 18
lastUpdated: 2026-12-07
outcomes:
    - "Which Node built-ins work in the server bundle, and which native module replaces the rest"
    - "How to run a command-line tool, stream its output, and what the App Sandbox allows"
    - "How to make a multi-step SQLite change atomic with `db.transaction()`"
---

The server bundle runs in a hidden WebKit view: it has `fetch`, streams, Web Crypto and
`localStorage`, and no Node. This guide shows what that means for npm packages, and how the native
modules fill in what Node would: processes, sockets, the environment and transactions.

```bash
npm add @sdxc/desktop @sdxc/result @sdxc/uuid remix
```

## What runs in the server bundle

`sdxc-desktop build` bundles the server for the browser, so Bun replaces the Node built-ins that
need no operating system with browser implementations, and the app's code starts with `process`,
`Buffer`, `global` and `setImmediate` already defined. An npm package that imports these bundles
and runs unchanged:

| Built-in                                                           | In the server bundle              |
| ------------------------------------------------------------------ | --------------------------------- |
| `buffer`, `events`, `path`, `util`, `string_decoder`, `url`        | Works                             |
| `querystring`, `assert`, `stream`, `punycode`, `timers`, `process` | Works                             |
| `async_hooks`                                                      | Works, across every `await`       |
| `fs`, `fs/promises`                                                | Use `@sdxc/desktop/macos/files`   |
| `child_process`                                                    | Use `@sdxc/desktop/macos/process` |
| `net`, `dgram`, `tls`                                              | Use `@sdxc/desktop/macos/net`     |
| `os`                                                               | Use the `os` and `env` modules    |
| `worker_threads`, `cluster`, an `http` server                      | Unavailable; the router serves    |

`process.env` holds only what the build defined, such as `NODE_ENV`. Import `process` as a
namespace (`import * as process from "node:process"`) or use the global, since the browser version
has no default export. A package that calls `fs.readFileSync` bundles but fails when it runs; look
for an option that takes the file's contents instead, and read them with `files.file(path).text()`.

## Keep request context across awaits

`AsyncLocalStorage` from `node:async_hooks` works in the server bundle, so per-request state set
in middleware is there in every function the request calls, after any `await`, timer or native
call, and two requests in flight never read each other's:

```ts
import { AsyncLocalStorage } from "node:async_hooks";

import { generateUUID } from "@sdxc/uuid/v4";

let requests = new AsyncLocalStorage<{ id: string }>();

let router = createRouter({
	middleware: [(ctx, next) => requests.run({ id: generateUUID() }, next)],
});

export async function audit(action: string) {
	await sqlite.query("app", "insert into audit (request, action) values (?, ?)", [
		requests.getStore()?.id ?? null,
		action,
	]);
}
```

WebKit has no async context of its own, so the build rewrites every `await` in the bundle, npm
packages included, to restore the store when the function resumes. Each `await` costs about
0.1 µs more; to skip the rewrite, set `server: { asyncContext: false }` in `defineApp()`, and a
store then holds only during synchronous code.

## Run a command-line tool

`process.run(command, args, options)` runs an executable to the end and answers its exit code with
everything it printed. Arguments are an array and never pass through a shell, so a value from a
form cannot inject a command:

```typescript {% title="app/services/git.ts" %}
import * as process from "@sdxc/desktop/macos/process";
import { isSuccess } from "@sdxc/result";

export async function lastCommit(
	folder: string,
	signal: AbortSignal,
): Promise<string | null> {
	let result = await process.run("git", ["log", "-1", "--format=%s"], {
		cwd: folder,
		timeout: 5000,
		signal,
	});
	if (!isSuccess(result) || result.data.code !== 0) return null;
	return result.data.stdout.trim();
}
```

Pass the request's `signal` from the controller, so leaving the page stops the process. A non-zero
exit is still a success, with its `code`, and so is a timeout, with `timedOut: true` and what the
tool printed before it stopped. The failures are `not-found`, `unsupported`, `aborted`,
`too-large` (past `maxBuffer`) and `invalid`. `input` writes to stdin, `env` adds variables, and
`encoding: "base64"` answers binary output. A command given by name is looked up on `PATH`, and an
app opened from Finder gets the system's (`/usr/bin:/bin:/usr/sbin:/sbin`), not your shell's, so
pass `env: { PATH: "/opt/homebrew/bin:/usr/bin:/bin" }` or a full path to reach a Homebrew tool.

For a long-running tool, `process.spawn` answers a subprocess once it starts. Its `stdout` and
`stderr` are async iterables that end when it exits, and `exited` tells how:

```typescript {% title="app/services/build-log.ts" %}
import * as process from "@sdxc/desktop/macos/process";
import { isFailure } from "@sdxc/result";

export async function follow(
	path: string,
	signal: AbortSignal,
	append: (chunk: string) => void,
) {
	let tail = await process.spawn("/usr/bin/tail", ["-f", path], { signal });
	if (isFailure(tail)) return null;
	for await (let chunk of tail.data.stdout) append(chunk);
	return tail.data.exited;
}
```

`write(data)` and `end()` on the subprocess feed its stdin, and `kill("SIGINT")` sends it a signal.
Aborting `signal` stops it, and so do quitting the app and reloading the server bundle. The signal
works on every macOS the app runs on, 14.0 included.

> [!WARNING]
> In the App Sandbox (`sandbox: true` or `build --app-store`), `run` and `spawn` answer
> `unsupported` for anything outside the app's bundle, as the Mac App Store requires. Ship the
> tool inside the `.app`, signed with the `com.apple.security.inherit` entitlement, and pass its
> path. `app.info()` answers `sandboxed`, so a route can hide the feature in that build.

## Open a socket

`net` speaks the protocols `fetch` and WebSockets cannot. `connect` answers a socket once it is
ready: `write` sends bytes, and `for await` reads what comes back. Leaving the loop keeps the
connection open, so a request/response protocol reads, writes and reads again:

```typescript {% title="app/services/redis.ts" %}
import * as net from "@sdxc/desktop/macos/net";
import { isFailure } from "@sdxc/result";

export async function ping(signal: AbortSignal): Promise<string | null> {
	let connected = await net.connect({ host: "127.0.0.1", port: 6379, signal });
	if (isFailure(connected)) return null;
	let socket = connected.data;
	await socket.write("PING\r\n");
	let answer = "";
	for await (let chunk of socket) {
		answer += chunk;
		if (answer.endsWith("\r\n")) break;
	}
	await socket.close();
	return answer.trim();
}
```

Pass the request's `signal`: aborting it fails a pending `connect` with `aborted` and closes the
socket once it is open. `tls: true` negotiates TLS with the system's trust store, and
`encoding: "bytes"` reads each chunk as a `Uint8Array` for binary protocols.

`net.listen({ port, signal })` starts a TCP server that yields each client as a socket, and
`net.bind({ port, signal })` a UDP port that yields each datagram with its sender and replies from
the same port with its own `send`; leaving the loop or aborting the signal stops either.
`net.send` sends one datagram from a fresh port. Servers accept on `127.0.0.1` unless you pass a
wider `host`, such as `"0.0.0.0"`, so nothing reaches the network by accident. A sandboxed build
already holds the network entitlements, so `net` needs no config.

## Read the environment and the Mac

`env` reads the environment the app was launched with like a `Map`: `get(name)`, `has`, `keys`,
`values`, `entries` and `size`, and `parse(schema)` checks it against a schema and answers a typed
copy. `os` answers what `node:os` would, with the same names: `macosVersion()`, `arch()`,
`hostname()`, `cpus()`, `totalmem()`, `freemem()` (the figure to compare against), `uptime()`,
`homedir()`, `tmpdir()`, `userInfo()` and more. `app.paths()` answers the folders the app writes
to:

```typescript {% title="app/services/machine.ts" %}
import * as os from "@sdxc/desktop/macos/os";
import { isFailure } from "@sdxc/result";

export async function describeMac(): Promise<string> {
	let version = await os.macosVersion();
	let model = await os.model();
	if (isFailure(version) || isFailure(model)) return "Unknown Mac";
	return `macOS ${version.data} on ${model.data}`;
}
```

## Make changes atomic

`db.transaction()` from `createSqliteDatabaseAdapter` holds the database for its callback: every
statement commits together, or none do when the callback throws. A nested `transaction()` rolls
back to its own savepoint, and each migration runs in a transaction of its own, so one that fails
halfway leaves nothing behind:

```typescript {% title="app/models/notes.ts" %}
import type { Database } from "remix/data-table";

import { column as c, table } from "remix/data-table";

const NOTES = table({
	name: "notes",
	columns: { id: c.integer().primaryKey(), body: c.text() },
});
const ARCHIVE = table({
	name: "archive",
	columns: { id: c.integer().primaryKey(), body: c.text() },
});

export async function archive(db: Database, id: number) {
	await db.transaction(async (tx) => {
		let note = await tx.find(NOTES, id);
		if (note === null) throw new Error("No such note");
		await tx.create(ARCHIVE, note);
		await tx.delete(NOTES, id);
	});
}
```

Inside the callback, query through `tx`: a call through the outer `db` waits for the transaction
to end. The host rolls a transaction back after 15 seconds without a statement
(`createSqliteDatabaseAdapter(name, { transactionTimeout })` changes it) and whenever the server
bundle reloads.

Without data-table, `db.transaction()` on an opened database does the same with plain SQL. A
success commits; a failure, a throw or an abort of `signal` rolls back. The callback's `signal`
aborts when the transaction ends, so work done for it stops with it:

```typescript {% title="app/models/archive.ts" %}
import * as sqlite from "@sdxc/desktop/macos/sqlite";
import { isFailure } from "@sdxc/result";

export function archive(id: number, signal: AbortSignal) {
	return sqlite.open("notes").transaction(
		async (tx) => {
			let copied = await tx.query(
				"insert into archive select * from notes where id = ?",
				[id],
			);
			if (isFailure(copied)) return copied;
			return tx.query("delete from notes where id = ?", [id]);
		},
		{ signal },
	);
}
```

## Test it

`stubNative()` answers the `process`, `net`, `os` and `env` calls from the test, and `sendEvent()`
delivers `net-data` for the `id` a `connect` call sent, or a subprocess's `process-output` for the
`id` its `spawn` call sent, the way the host does. `sqliteStubs()` runs transactions over in-memory
SQLite, rollbacks included:

```typescript {% title="app/models/notes.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { sqliteStubs } from "@sdxc/desktop/test/sqlite";
import { expect, test } from "vitest";

import { openDatabase } from "~/app/initializers/database";
import { archive } from "~/app/models/notes";

test("a missing note archives nothing", async () => {
	let native = stubNative({ ...sqliteStubs() });
	let db = await openDatabase();

	await expect(archive(db, 404)).rejects.toThrow("No such note");
	expect(await db.exec("select count(*) as count from archive")).toMatchObject({
		rows: [{ count: 0 }],
	});
	native.restore();
});
```

## Where to go next

- [Store data](/pkg/desktop/guides/store-data) — open and migrate the database these transactions
  run on.
- [Open and save files](/pkg/desktop/guides/files) — the `files` module that stands in for `fs`.
- [Ship your app](/pkg/desktop/guides/ship-your-app) — what the App Sandbox changes for
  processes and sockets.
