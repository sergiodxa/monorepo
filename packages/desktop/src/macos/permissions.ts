/**
 * The app's access to protected resources, shaped like the web's `navigator.permissions`:
 * `query` reads a kind, `request` asks for it, `watch` follows it, `openSettings` opens its
 * System Settings pane, and `define` declares up front every kind a feature needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { PermissionsSpec } from "../config.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";
import { on } from "./events.js";

/**
 * A protected resource. The kinds of the config's `permissions` need a reason there, and
 * `appleMusic` also the `musickit` capability; the other four are granted by the user alone.
 */
export type PermissionKind =
	| keyof PermissionsSpec
	| "notifications"
	| "screenRecording"
	| "accessibility"
	| "fullDiskAccess";

/**
 * Where the app stands. `prompt` means asking shows the system prompt; `restricted` is a
 * limit the user cannot lift (parental controls, a managed Mac). Screen recording,
 * accessibility and Full Disk Access answer only `granted` or `denied`.
 */
export type PermissionState = "granted" | "denied" | "prompt" | "restricted";

/** How much a feature depends on a kind: a `required` one gates it, an `optional` one adds to it. */
export type PermissionNeed = "required" | "optional";

/** A feature's kinds and how much it needs each, a plain object that may come from JSON. */
export type PermissionNeeds = Partial<Record<PermissionKind, PermissionNeed>>;

/** Where every kind of a {@link PermissionSet} stands. */
export interface PermissionReport<Kind extends PermissionKind> {
	states: Record<Kind, PermissionState>;
	/** Every `required` kind is `granted`, so the feature can run. */
	ready: boolean;
	/** The `required` kinds still short of `granted`, in declaration order. */
	missing: Kind[];
}

/** A feature's declared kinds, read, asked for and followed together. */
export interface PermissionSet<Kind extends PermissionKind> {
	readonly needs: Readonly<Record<Kind, PermissionNeed>>;
	/** Reads every kind without asking the user. */
	query(): Promise<Result<PermissionReport<Kind>, NativeError>>;
	/**
	 * Asks for each kind still at `prompt`, one prompt at a time in declaration order, and
	 * answers where they all stand; fails with the first kind that fails.
	 */
	request(): Promise<Result<PermissionReport<Kind>, NativeError>>;
	/** Yields the report now and again whenever a kind changes, as {@link watch} does. */
	watch(
		options?: WatchOptions,
	): Promise<Result<AsyncIterable<PermissionReport<Kind>>, NativeError>>;
}

/** Options for {@link watch}. */
export interface WatchOptions {
	/** Ends the iteration when aborted. */
	signal?: AbortSignal;
}

/**
 * The app's access to `kind` right now, without asking. A kind the config's `permissions`
 * leaves out answers `denied`, as the web answers for a feature its policy blocks.
 *
 * @returns Fails with `undeclared` for `appleMusic` when the config lacks the `musickit` capability.
 */
export async function query(kind: PermissionKind): Promise<Result<PermissionState, NativeError>> {
	return call<PermissionState>("permissions", "query", { kind });
}

/**
 * Shows the system prompt for a kind at `prompt` and answers the state the user leaves it in.
 * Screen recording and accessibility answer before the user chooses in System Settings, so
 * {@link watch} reports their grant (screen recording applies after a relaunch).
 *
 * @returns Fails with `undeclared` for a kind the config leaves out, and `unsupported` for Full Disk Access.
 */
export async function request(kind: PermissionKind): Promise<Result<PermissionState, NativeError>> {
	return call<PermissionState>("permissions", "request", { kind });
}

/** Opens the System Settings pane where the user grants or revokes `kind`; fails with `failed` when it does not open. */
export async function openSettings(kind: PermissionKind): Promise<Result<void, NativeError>> {
	return call("permissions", "openSettings", { kind });
}

/**
 * Yields the state of `kind` now and again each time it changes, read whenever the app
 * becomes active, which is when the user returns from System Settings. Ends when `signal`
 * aborts, and throws the failure of a later read.
 *
 * @example for await (let state of watched.data) render(state);
 */
export async function watch(
	kind: PermissionKind,
	options: WatchOptions = {},
): Promise<Result<AsyncIterable<PermissionState>, NativeError>> {
	let current = await query(kind);
	if (isFailure(current)) return current;
	return success(follow(current.data, () => query(kind), Object.is, options.signal));
}

/**
 * Declares the kinds a feature needs, so a page reads, asks for and follows them as one.
 *
 * @example const RECORDER = permissions.define({ microphone: "required", screenRecording: "optional" });
 * @example let report = await RECORDER.request(); if (isSuccess(report) && report.data.ready) start();
 */
export function define<const Needs extends PermissionNeeds>(
	needs: Needs,
): PermissionSet<Extract<keyof Needs, PermissionKind>> {
	type Kind = Extract<keyof Needs, PermissionKind>;
	let declared = needs as Readonly<Record<Kind, PermissionNeed>>;
	let kinds = Object.keys(declared) as Kind[];
	let read = () => report(declared, kinds, query);
	return {
		needs: declared,
		query: read,
		request: () => report(declared, kinds, ask),
		async watch(options = {}) {
			let current = await read();
			if (isFailure(current)) return current;
			return success(follow(current.data, read, sameReport, options.signal));
		},
	};
}

/** Asks for `kind` only while it is at `prompt`, so a decided kind costs a single read. */
async function ask(kind: PermissionKind): Promise<Result<PermissionState, NativeError>> {
	let current = await query(kind);
	if (isFailure(current) || current.data !== "prompt") return current;
	return request(kind);
}

/** Reads each kind through `read` one after another, so system prompts never overlap. */
async function report<Kind extends PermissionKind>(
	needs: Readonly<Record<Kind, PermissionNeed>>,
	kinds: Kind[],
	read: (kind: Kind) => Promise<Result<PermissionState, NativeError>>,
): Promise<Result<PermissionReport<Kind>, NativeError>> {
	let states = {} as Record<Kind, PermissionState>;
	for (let kind of kinds) {
		let state = await read(kind);
		if (isFailure(state)) return state;
		states[kind] = state.data;
	}
	let missing = kinds.filter((kind) => needs[kind] === "required" && states[kind] !== "granted");
	return success({ states, ready: missing.length === 0, missing });
}

/** Two reports match when every kind stands where it did. */
function sameReport<Kind extends PermissionKind>(
	a: PermissionReport<Kind>,
	b: PermissionReport<Kind>,
): boolean {
	return (Object.keys(a.states) as Kind[]).every((kind) => a.states[kind] === b.states[kind]);
}

/**
 * Yields `initial`, then re-reads each time the app becomes active and yields what changed.
 * An activation during a slow read is kept, so the next read follows it.
 *
 * @yields The value now, then each changed one.
 */
async function* follow<Value>(
	initial: Value,
	read: () => Promise<Result<Value, NativeError>>,
	same: (a: Value, b: Value) => boolean,
	signal: AbortSignal | undefined,
): AsyncGenerator<Value, void> {
	let inbox: { stale: boolean; wake: (() => void) | null } = { stale: false, wake: null };
	let wake = () => inbox.wake?.();
	let stop = on(
		"activity",
		({ active }) => {
			if (!active) return;
			inbox.stale = true;
			wake();
		},
		{ signal },
	);
	signal?.addEventListener("abort", wake, { once: true });
	try {
		let last = initial;
		yield last;
		for (;;) {
			if (!inbox.stale && !signal?.aborted)
				await new Promise<void>((resolve) => (inbox.wake = resolve));
			if (signal?.aborted) return;
			inbox.stale = false;
			let next = await read();
			if (isFailure(next)) throw next.error;
			if (same(last, next.data)) continue;
			last = next.data;
			yield last;
		}
	} finally {
		stop();
		signal?.removeEventListener("abort", wake);
	}
}
