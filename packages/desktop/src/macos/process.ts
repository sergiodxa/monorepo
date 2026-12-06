/**
 * The `process` native module: runs an executable with its arguments as an array, never
 * through a shell, and answers its output, or spawns it as a subprocess whose output streams
 * as async iterables. A sandboxed app runs only executables it ships, as App Store review asks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";

import { bytesToBase64 } from "../base64.js";

import { NativeError, call } from "./call.js";
import { on } from "./events.js";

/** How output crosses back: `utf8` text, or `base64` for bytes such as an image. */
export type OutputEncoding = "utf8" | "base64";

/** Where and how a process starts. */
export interface SpawnOptions {
	/** The working directory; `~` expands, and a missing folder fails with `not-found`. */
	cwd?: string;
	/** Variables added to the app's own environment; `PATH` here also finds a bare command. */
	env?: Record<string, string>;
	/** @default "utf8" */
	encoding?: OutputEncoding;
	/** Aborting stops the process: `SIGTERM`, then `SIGKILL` two seconds later. */
	signal?: AbortSignal;
}

/** What {@link run} takes on top of {@link SpawnOptions}. */
export interface RunOptions extends SpawnOptions {
	/** Written to stdin, which then closes; without it stdin closes at once. */
	input?: string | Uint8Array;
	/** Milliseconds before the process is stopped and the run answers with `timedOut: true`. */
	timeout?: number;
	/** Bytes either stream may print before the process is stopped and the run fails with `too-large`. */
	maxBuffer?: number;
}

/** Every macOS signal, for {@link Subprocess.kill} and for reporting what stopped a process. */
export type Signal =
	| "SIGHUP"
	| "SIGINT"
	| "SIGQUIT"
	| "SIGILL"
	| "SIGTRAP"
	| "SIGABRT"
	| "SIGEMT"
	| "SIGFPE"
	| "SIGKILL"
	| "SIGBUS"
	| "SIGSEGV"
	| "SIGSYS"
	| "SIGPIPE"
	| "SIGALRM"
	| "SIGTERM"
	| "SIGURG"
	| "SIGSTOP"
	| "SIGTSTP"
	| "SIGCONT"
	| "SIGCHLD"
	| "SIGTTIN"
	| "SIGTTOU"
	| "SIGIO"
	| "SIGXCPU"
	| "SIGXFSZ"
	| "SIGVTALRM"
	| "SIGPROF"
	| "SIGWINCH"
	| "SIGINFO"
	| "SIGUSR1"
	| "SIGUSR2";

/** How a process ended: `code` when it exited, `signal` when a signal stopped it. */
export interface Exit {
	code: number | null;
	signal: Signal | null;
}

/** A finished run: how it ended, everything it printed, and whether its timeout stopped it. */
export interface RunResult extends Exit {
	stdout: string;
	stderr: string;
	timedOut: boolean;
}

/**
 * A running process. Each output stream buffers until read and ends when the process exits;
 * leaving a loop early discards the rest of that stream and keeps the process running.
 */
export interface Subprocess {
	readonly pid: number;
	readonly stdout: AsyncIterable<string>;
	readonly stderr: AsyncIterable<string>;
	/** Settles once both streams end and the process exits, however it stopped. */
	readonly exited: Promise<Exit>;
	/** Writes to stdin in order; fails with `closed` once the process stopped reading or exited. */
	write(data: string | Uint8Array): Promise<Result<void, NativeError>>;
	/** Closes stdin, which a program reading to the end waits for. */
	end(): Promise<Result<void, NativeError>>;
	/** Sends `signal` as is; after the process exited this succeeds and sends nothing. */
	kill(signal?: Signal): Promise<Result<void, NativeError>>;
}

/** One `process-output` event a {@link Subprocess} reads for you: output for `id`, then its exit. */
export type ProcessOutput =
	| { id: string; type: "stdout" | "stderr"; data: string }
	| ({ id: string; type: "exit" } & Exit);

/** Bytes as they cross to Swift: text as is, bytes as base64. */
function wire(data: string | Uint8Array): string | { base64: string } {
	return typeof data === "string" ? data : { base64: bytesToBase64(data) };
}

/** The bridge arguments for `command`, leaving out what the caller left out. */
function message(id: string, command: string, args: readonly string[], options: RunOptions) {
	let { input, signal: _signal, ...rest } = options;
	let base = { id, command, args: [...args], ...rest };
	return input === undefined ? base : { ...base, input: wire(input) };
}

/** The failure an aborted signal answers, matching what Swift answers mid-call. */
function cancelled(): Result<never, NativeError> {
	return failure(new NativeError("cancelled", "The process was aborted."));
}

/**
 * Runs `command` (a path, or a name looked up on `PATH`) to the end. A non-zero exit and a
 * timeout are successes with their `code`, `signal` and output so far; failures are
 * `not-found`, `unsupported` (sandboxed, outside the bundle), `cancelled`, `too-large`, `invalid` and `failed`.
 *
 * @example let result = await process.run("git", ["status", "--short"], { cwd: "~/Code/app", signal: ctx.request.signal });
 */
export async function run(
	command: string,
	args: readonly string[] = [],
	options: RunOptions = {},
): Promise<Result<RunResult, NativeError>> {
	let { signal } = options;
	if (signal?.aborted) return cancelled();
	let id = generateUUID();
	let abort = () => void call("process", "cancel", { id });
	signal?.addEventListener("abort", abort, { once: true });
	let result = await call<RunResult>("process", "run", message(id, command, args, options));
	signal?.removeEventListener("abort", abort);
	return result;
}

/** Chunks of one stream not yet read, and how a waiting reader is woken. */
interface Inbox {
	chunks: string[];
	ended: boolean;
	wake: (() => void) | null;
}

/** An empty inbox, open for chunks. */
function inbox(): Inbox {
	return { chunks: [], ended: false, wake: null };
}

/** Closes `box`, waking a reader so its loop ends after the chunks already received. */
function close(box: Inbox): void {
	box.ended = true;
	box.wake?.();
}

/**
 * Yields each chunk in `box` as it arrives and ends once it is closed; leaving early closes
 * it and drops what it held, so an unread stream stops growing.
 *
 * @yields The next chunk of output.
 */
async function* drain(box: Inbox): AsyncGenerator<string, void> {
	try {
		for (;;) {
			let chunk = box.chunks.shift();
			if (chunk !== undefined) yield chunk;
			else if (box.ended) return;
			else await new Promise<void>((resolve) => (box.wake = resolve));
		}
	} finally {
		box.chunks = [];
		box.ended = true;
	}
}

/**
 * Starts `command` and answers it as a {@link Subprocess} once it runs. It stops when
 * `signal` aborts, the app quits or the server bundle reloads. Fails like {@link run},
 * and with `cancelled` when `signal` aborts before the process starts.
 *
 * @example let tail = await process.spawn("tail", ["-f", "/var/log/system.log"], { signal });
 * @example for await (let line of tail.data.stdout) log(line);
 */
export async function spawn(
	command: string,
	args: readonly string[] = [],
	options: SpawnOptions = {},
): Promise<Result<Subprocess, NativeError>> {
	let { signal } = options;
	if (signal?.aborted) return cancelled();
	let id = generateUUID();
	let streams = { stdout: inbox(), stderr: inbox() };
	let finished = false;
	let settle: (exit: Exit) => void = () => {};
	let exited = new Promise<Exit>((resolve) => (settle = resolve));
	let abort = () => void call("process", "cancel", { id });
	let off = on("process-output", (event) => {
		if (event.id !== id) return;
		if (event.type !== "exit") {
			let box = streams[event.type];
			if (!box.ended) box.chunks.push(event.data);
			return box.wake?.();
		}
		finished = true;
		off();
		signal?.removeEventListener("abort", abort);
		close(streams.stdout);
		close(streams.stderr);
		settle({ code: event.code, signal: event.signal });
	});
	signal?.addEventListener("abort", abort, { once: true });
	let started = await call<{ pid: number }>(
		"process",
		"spawn",
		message(id, command, args, options),
	);
	if (isFailure(started) || signal?.aborted) {
		off();
		signal?.removeEventListener("abort", abort);
		if (isFailure(started)) return started;
		abort();
		return cancelled();
	}
	return success({
		pid: started.data.pid,
		stdout: { [Symbol.asyncIterator]: () => drain(streams.stdout) },
		stderr: { [Symbol.asyncIterator]: () => drain(streams.stderr) },
		exited,
		async write(data) {
			if (finished) return failure(new NativeError("closed", "The process has exited."));
			return call("process", "write", { id, data: wire(data) });
		},
		async end() {
			if (finished) return success(undefined);
			return call("process", "end", { id });
		},
		async kill(name = "SIGTERM") {
			if (finished) return success(undefined);
			return call("process", "kill", { id, signal: name });
		},
	});
}

/**
 * The full path of the executable `name` on `PATH`, or `null`. An app opened from Finder
 * gets the system `PATH` (`/usr/bin:/bin:/usr/sbin:/sbin`), not a shell profile's.
 */
export async function which(name: string): Promise<Result<string | null, NativeError>> {
	return call<string | null>("process", "which", { name });
}
