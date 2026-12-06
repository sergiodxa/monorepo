/**
 * The `process` native module: runs an executable with its arguments as an array, never
 * through a shell, and answers its output, or streams it as `process-output` events. A
 * sandboxed app runs only executables it ships, so App Store builds stay within review rules.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { bytesToBase64 } from "../base64.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** How output crosses back: `utf8` text, or `base64` for bytes such as an image. */
export type OutputEncoding = "utf8" | "base64";

/** Where and how a process starts. */
export interface SpawnOptions {
	/** The working directory; `~` expands. */
	cwd?: string;
	/** Variables added to the app's own environment for this process. */
	env?: Record<string, string>;
	/** @default "utf8" */
	encoding?: OutputEncoding;
}

/** What {@link run} takes on top of {@link SpawnOptions}. */
export interface RunOptions extends SpawnOptions {
	/** Written to stdin, which then closes; without it stdin closes at once. */
	input?: string | Uint8Array;
	/** Milliseconds before the process is stopped and the run fails with `timeout`. */
	timeout?: number;
}

/** How a process ended: `code` when it exited, `signal` when a signal stopped it. */
export interface Exit {
	code: number | null;
	signal: string | null;
}

/** A finished run: how it ended and everything it printed. */
export interface RunResult extends Exit {
	stdout: string;
	stderr: string;
}

/** A signal {@link kill} sends. */
export type Signal =
	| "SIGTERM"
	| "SIGKILL"
	| "SIGINT"
	| "SIGHUP"
	| "SIGQUIT"
	| "SIGUSR1"
	| "SIGUSR2";

/** One `process-output` event: a chunk of stdout or stderr, then the exit, always last. */
export type ProcessOutput =
	| { id: string; type: "stdout" | "stderr"; data: string }
	| ({ id: string; type: "exit" } & Exit);

/** Bytes as they cross to Swift: text as is, bytes as base64. */
function wire(data: string | Uint8Array): string | { base64: string } {
	return typeof data === "string" ? data : { base64: bytesToBase64(data) };
}

/** The bridge arguments for `command`, leaving out what the caller left out. */
function message(command: string, args: readonly string[], options: RunOptions) {
	let { input, ...rest } = options;
	return input === undefined
		? { command, args: [...args], ...rest }
		: { command, args: [...args], ...rest, input: wire(input) };
}

/**
 * Runs `command` (a path, or a name looked up on `PATH`) to the end. A non-zero exit is a
 * success with its `code`; failures are `not-found`, `unsupported` (sandboxed, outside the
 * bundle), `timeout`, `invalid` and `failed`.
 *
 * @example let result = await process.run("git", ["status", "--short"], { cwd: "~/Code/app" });
 */
export async function run(
	command: string,
	args: readonly string[] = [],
	options: RunOptions = {},
): Promise<Result<RunResult, NativeError>> {
	return call<RunResult>("process", "run", message(command, args, options));
}

/**
 * Starts `command` and answers its id at once. Output arrives as `process-output` events
 * for that id, ending with one `exit` event; the process stops when the app quits or
 * the server bundle reloads.
 *
 * @example let id = await process.spawn("tail", ["-f", "/var/log/system.log"]);
 */
export async function spawn(
	command: string,
	args: readonly string[] = [],
	options: SpawnOptions = {},
): Promise<Result<string, NativeError>> {
	return call<string>("process", "spawn", message(command, args, options));
}

/** Writes to process `id`'s stdin; fails with `closed` once it stopped reading. */
export async function write(
	id: string,
	data: string | Uint8Array,
): Promise<Result<void, NativeError>> {
	return call("process", "write", { id, data: wire(data) });
}

/** Closes process `id`'s stdin, which a program reading to the end waits for. */
export async function end(id: string): Promise<Result<void, NativeError>> {
	return call("process", "end", { id });
}

/** Sends `signal` to process `id`; its `exit` event follows once it stops. */
export async function kill(
	id: string,
	signal: Signal = "SIGTERM",
): Promise<Result<void, NativeError>> {
	return call("process", "kill", { id, signal });
}

/**
 * The full path of the executable `name` on `PATH`, or `null`. An app opened from Finder
 * gets the system `PATH` (`/usr/bin:/bin:/usr/sbin:/sbin`), not a shell profile's.
 */
export async function which(name: string): Promise<Result<string | null, NativeError>> {
	return call<string | null>("process", "which", { name });
}
