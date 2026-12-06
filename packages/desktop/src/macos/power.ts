/**
 * Keeps the display or the whole Mac awake while work runs, and reads the power state:
 * battery, thermal pressure, Low Power Mode, idle time and screen lock. Changes arrive
 * as `power` events (`lock`, `unlock`, `battery`, `ac`, `ups`, `thermal`, `low-power`,
 * `sleep`, `wake`).
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";

import { NativeError, call } from "./call.js";

/** `display` keeps the screen on; `system` lets it dim but keeps the Mac from idle sleep. */
export type SleepKind = "display" | "system";

/** How hard macOS is working to keep the Mac cool, from `ProcessInfo.thermalState`. */
export type ThermalState = "nominal" | "fair" | "serious" | "critical";

/** What powers the Mac; the `power` event names a switch to each with the same word. */
export type PowerSource = "ac" | "battery" | "ups";

/** The internal battery right now. */
export interface Battery {
	/** Charge from 0 to 1. */
	level: number;
	charging: boolean;
	/**
	 * Minutes until empty while discharging, or until full while charging; `null` while
	 * macOS is still estimating or the battery is full.
	 */
	minutesRemaining: number | null;
}

/** The power state right now. */
export interface PowerState {
	source: PowerSource;
	/** `null` on a Mac without an internal battery. */
	battery: Battery | null;
	thermal: ThermalState;
	lowPowerMode: boolean;
	/** Seconds since the last keyboard, mouse or trackpad input in this login session. */
	idleSeconds: number;
	/** Whether the screen is locked, `null` when macOS does not report it. */
	locked: boolean | null;
}

/** How `keepAwake` names and ends its hold. */
export interface KeepAwakeOptions {
	/** Shows in Activity Monitor and `pmset -g assertions`; defaults to "<app> is working". */
	reason?: string;
	/** Aborting it lets the Mac sleep again. */
	signal?: AbortSignal;
}

/** `keepAwake` without a callback holds until `signal` aborts, so the signal is required. */
export interface HeldKeepAwakeOptions extends KeepAwakeOptions {
	signal: AbortSignal;
}

/**
 * Keeps the Mac from idle sleep until `signal` aborts or the app quits. Fails with
 * `aborted` when the signal aborts before macOS grants the hold.
 *
 * @example await power.keepAwake("display", { signal: presentation.signal });
 */
export async function keepAwake(
	kind: SleepKind,
	options: HeldKeepAwakeOptions,
): Promise<Result<void, NativeError>>;
/**
 * Keeps the Mac from idle sleep while `work` runs and answers what it resolves to. `work`
 * receives a signal that aborts with `options.signal`, which also ends the hold early; a
 * throw from `work` releases the hold and rejects.
 *
 * @example await power.keepAwake("system", (signal) => exportVault(signal), { reason: "Exporting" });
 */
export async function keepAwake<Value>(
	kind: SleepKind,
	work: (signal: AbortSignal) => Value | Promise<Value>,
	options?: KeepAwakeOptions,
): Promise<Result<Value, NativeError>>;
export async function keepAwake<Value>(
	kind: SleepKind,
	workOrOptions: ((signal: AbortSignal) => Value | Promise<Value>) | HeldKeepAwakeOptions,
	options: KeepAwakeOptions = {},
): Promise<Result<Value | void, NativeError>> {
	if (typeof workOrOptions !== "function") {
		let held = await hold(kind, workOrOptions);
		return isFailure(held) ? held : success(undefined);
	}
	return holdWhile(kind, workOrOptions, options);
}

/**
 * Asks Swift for an assertion and answers the function that releases it; the caller's
 * signal releases it too. A release before Swift answers reaches Swift after the grant,
 * so the hold never outlives an aborted signal.
 */
async function hold(
	kind: SleepKind,
	{ reason, signal }: KeepAwakeOptions,
): Promise<Result<() => void, NativeError>> {
	if (signal?.aborted) return failure(abortedError());
	let id = generateUUID();
	let released = false;
	let release = () => {
		if (released) return;
		released = true;
		signal?.removeEventListener("abort", release);
		void call("power", "cancel", { id });
	};
	signal?.addEventListener("abort", release, { once: true });
	let granted = await call(
		"power",
		"keepAwake",
		reason === undefined ? { id, kind } : { id, kind, reason },
	);
	if (isFailure(granted)) {
		released = true;
		signal?.removeEventListener("abort", release);
		return granted;
	}
	if (signal?.aborted) return failure(abortedError());
	return success(release);
}

/** Holds an assertion for as long as `work` runs, releasing it however `work` settles. */
async function holdWhile<Value>(
	kind: SleepKind,
	work: (signal: AbortSignal) => Value | Promise<Value>,
	options: KeepAwakeOptions,
): Promise<Result<Value, NativeError>> {
	let held = await hold(kind, options);
	let { signal } = options;
	if (isFailure(held)) return held;
	let controller = new AbortController();
	let abort = () => controller.abort(signal?.reason);
	signal?.addEventListener("abort", abort, { once: true });
	try {
		return success(await work(controller.signal));
	} finally {
		signal?.removeEventListener("abort", abort);
		held.data();
	}
}

/** The failure for a signal that aborted before macOS granted the hold. */
function abortedError(): NativeError {
	return new NativeError("aborted", "The hold was aborted before macOS granted it.");
}

/** The power source, battery, thermal pressure, Low Power Mode, idle time and lock state. */
export async function state(): Promise<Result<PowerState, NativeError>> {
	return call<PowerState>("power", "state");
}
