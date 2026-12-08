---
title: Run command-line tools
description: Run an executable to the end and read its output, or spawn it and stream stdout and stderr, with arguments passed as an array and never through a shell.
section:
    title: macOS APIs
    order: 4.85
group:
    title: System and devices
    order: 3
order: 15
lastUpdated: 2026-12-07
outcomes:
    - "How to run a tool to the end with input, a timeout and an output limit, and read what it printed"
    - "How to spawn a long-running process, stream its output, write to its stdin and stop it"
    - "How a sandboxed build finds and runs only the executables it ships"
---

The `process` module runs executables from the server bundle, which has no `child_process`. It
passes arguments as an array, never through a shell, so a value from a form can never become a
second command. This guide builds a notes app that reads the last commit of a folder with `git` and
streams a build log to a page.

```bash
npm add @sdxc/desktop @sdxc/result
```

An app opened from Finder gets the system `PATH` (`/usr/bin:/bin:/usr/sbin:/sbin`), never your
shell profile's, so a tool installed by Homebrew needs its full path or a `PATH` in `env`. A build
running in the App Sandbox, as every Mac App Store build does, runs only executables inside its own
bundle, each signed with the `com.apple.security.inherit` entitlement; anything else fails with
`unsupported`. `app.info()` answers `sandboxed` to tell the two builds apart.

## Run a tool to the end

`process.run(command, args, options)` runs `command`, a path or a name looked up on `PATH`, and
answers its `stdout`, `stderr`, exit `code`, the `signal` that stopped it, and `timedOut`. A
non-zero exit and a timeout are successes, so you read the code yourself. Pass the request's signal
so the process stops when the page goes away:

```typescript {% title="app/http/controllers/last-commit.ts" %}
import * as process from "@sdxc/desktop/macos/process";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.lastCommit, async (ctx) => {
	let result = await process.run("/usr/bin/git", ["log", "-1", "--format=%s"], {
		cwd: "~/Documents/Notes",
		timeout: 5_000,
		signal: ctx.request.signal,
	});
	if (isFailure(result)) return new Response(result.error.message, { status: 500 });
	if (result.data.code !== 0)
		return new Response(result.data.stderr, { status: 422 });
	return Response.json({ subject: result.data.stdout.trim() });
});
```

`cwd` expands `~` and fails with `not-found` for a missing folder. `env` adds variables to the
app's own environment. `input` is written to stdin, which then closes; without it stdin closes at
once. `timeout` stops the process after that many milliseconds and answers `timedOut: true`.
`maxBuffer` stops it once either stream prints more than that many bytes and fails with
`too-large`. `encoding: "base64"` answers the output as base64 for a tool that prints bytes, such
as an image converter. Aborting `signal` sends `SIGTERM`, then `SIGKILL` two seconds later, and
fails a pending call with `aborted`.

## Find an executable

`process.which(name)` answers the full path of `name` on `PATH`, or `null`:

```typescript {% title="app/services/tools.ts" %}
import * as process from "@sdxc/desktop/macos/process";
import { isSuccess } from "@sdxc/result";

export async function hasPandoc(): Promise<boolean> {
	let found = await process.which("pandoc");
	return isSuccess(found) && found.data !== null;
}
```

## Spawn a long-running process

`process.spawn(command, args, options)` answers a `Subprocess` once the process runs, with its
`pid`, `stdout` and `stderr` as async iterables, and `exited`, a promise of the exit `code` and
`signal`. Each stream buffers until you read it and ends when the process exits; leaving a loop
early discards the rest of that stream and keeps the process running. The process stops when
`signal` aborts, the app quits or the server bundle reloads:

```typescript {% title="app/http/controllers/build-log.ts" %}
import * as process from "@sdxc/desktop/macos/process";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.buildLog, async (ctx) => {
	let tail = await process.spawn("/usr/bin/tail", ["-f", "/tmp/build.log"], {
		signal: ctx.request.signal,
	});
	if (isFailure(tail)) return new Response(tail.error.message, { status: 500 });
	let encoder = new TextEncoder();
	let output = tail.data.stdout;
	let body = new ReadableStream<Uint8Array>({
		async start(controller) {
			for await (let chunk of output) controller.enqueue(encoder.encode(chunk));
			controller.close();
		},
	});
	return new Response(body, {
		headers: { "content-type": "text/plain; charset=utf-8" },
	});
});
```

## Write to stdin and stop the process

`subprocess.write(data)` writes text or bytes to stdin in order and fails with `closed` once the
process stopped reading or exited. `subprocess.end()` closes stdin, which a program reading to the
end waits for. `subprocess.kill(signal)` sends a signal, `SIGTERM` by default, and succeeds without
sending anything once the process has exited:

```typescript {% title="app/services/word-count.ts" %}
import type { Result } from "@sdxc/result";

import { NativeError } from "@sdxc/desktop/macos";
import * as process from "@sdxc/desktop/macos/process";
import { failure, isFailure, success } from "@sdxc/result";

export async function wordCount(
	text: string,
	signal: AbortSignal,
): Promise<Result<number, NativeError>> {
	let child = await process.spawn("/usr/bin/wc", ["-w"], { signal });
	if (isFailure(child)) return child;
	let written = await child.data.write(text);
	if (isFailure(written)) return written;
	let ended = await child.data.end();
	if (isFailure(ended)) return ended;
	let output = "";
	for await (let chunk of child.data.stdout) output += chunk;
	let exit = await child.data.exited;
	if (exit.code !== 0)
		return failure(new NativeError("failed", "wc could not count the words."));
	return success(Number.parseInt(output.trim(), 10));
}
```

## Failures

| Code          | Means for the caller                                                         |
| ------------- | ---------------------------------------------------------------------------- |
| `unavailable` | The code runs outside the app, such as in a test or a browser                |
| `not-found`   | No executable at that path or on `PATH`, or the `cwd` folder is missing      |
| `unsupported` | A sandboxed build tried to run an executable outside its bundle              |
| `invalid`     | The arguments are malformed                                                  |
| `too-large`   | A stream printed more than `maxBuffer` bytes, so `run()` stopped the process |
| `closed`      | `write()` after the process stopped reading stdin or exited                  |
| `aborted`     | The `signal` aborted before the call answered                                |
| `failed`      | The process could not start, or the work failed                              |

A non-zero exit code and a timeout are successes: read `code`, `signal` and `timedOut` from the
answer.

## Pattern: Convert a file with a tool the app ships

A sandboxed build runs a converter from its own `Resources` folder, found through `app.paths()`,
and reads the output as bytes with `encoding: "base64"`.

```typescript {% title="app/services/thumbnails.ts" %}
import type { Result } from "@sdxc/result";

import { NativeError } from "@sdxc/desktop/macos";
import * as app from "@sdxc/desktop/macos/app";
import * as process from "@sdxc/desktop/macos/process";
import { failure, isFailure, success } from "@sdxc/result";

export async function thumbnail(
	path: string,
	signal: AbortSignal,
): Promise<Result<Uint8Array, NativeError>> {
	let paths = await app.paths();
	if (isFailure(paths)) return paths;
	let result = await process.run(
		`${paths.data.resources}/bin/thumb`,
		[path, "--png", "--size=256"],
		{
			encoding: "base64",
			timeout: 10_000,
			maxBuffer: 4 * 1024 * 1024,
			signal,
		},
	);
	if (isFailure(result)) return result;
	if (result.data.timedOut || result.data.code !== 0) {
		return failure(
			new NativeError("failed", result.data.stderr || "The converter failed."),
		);
	}
	return success(
		Uint8Array.from(atob(result.data.stdout), (char) => char.charCodeAt(0)),
	);
}
```

## Pattern: Run a Homebrew tool when it is installed

A direct-download build looks the tool up on a `PATH` that includes Homebrew's folders, and the
page hides the feature when it is missing.

```typescript {% title="app/services/pandoc.ts" %}
import type { NativeError } from "@sdxc/desktop/macos";
import type { Result } from "@sdxc/result";

import * as process from "@sdxc/desktop/macos/process";
import { isFailure, success } from "@sdxc/result";

const PATH = "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin";

export async function toHTML(
	markdown: string,
	signal: AbortSignal,
): Promise<Result<string | null, NativeError>> {
	let result = await process.run("pandoc", ["--from=markdown", "--to=html"], {
		env: { PATH },
		input: markdown,
		timeout: 15_000,
		signal,
	});
	if (isFailure(result)) {
		return result.error.code === "not-found" ? success(null) : result;
	}
	return success(result.data.code === 0 ? result.data.stdout : null);
}
```

## Where to go next

Read the launch environment with [Read environment variables](/pkg/desktop/guides/macos/env), hand files to
other apps with [Open URLs and files in other apps](/pkg/desktop/guides/macos/shell), and see what the
server bundle offers in place of Node with the [Node APIs guide](/pkg/desktop/guides/node-apis).
