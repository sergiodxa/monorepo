/**
 * Keeps the display or the whole Mac awake while work runs, and reads the power state:
 * battery, thermal pressure, Low Power Mode, idle time and screen lock. Changes arrive
 * as `power` events (`lock`, `unlock`, `battery`, `ac`, `thermal`, `sleep`, `wake`).
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** `display` keeps the screen on; `system` lets it dim but keeps the Mac from idle sleep. */
export type SleepKind = "display" | "system";

/** How hard macOS is working to keep the Mac cool, from `ProcessInfo.thermalState`. */
export type ThermalState = "nominal" | "fair" | "serious" | "critical";

/** The power state right now. */
export interface PowerState {
	/** Whether the battery, rather than a power adapter, powers the Mac. */
	onBattery: boolean;
	/** The internal battery's charge from 0 to 1, `null` on a Mac without one. */
	batteryLevel: number | null;
	/** `null` on a Mac without a battery. */
	charging: boolean | null;
	thermal: ThermalState;
	lowPowerMode: boolean;
	/** Seconds since the last keyboard, mouse or trackpad input in this login session. */
	idleSeconds: number;
	/** Whether the screen is locked, `null` when macOS does not report it. */
	locked: boolean | null;
}

/**
 * Keeps the Mac from sleeping while idle until `allowSleep(id)` or the app quits, and
 * answers the assertion's id. `reason` shows in Activity Monitor and `pmset -g assertions`.
 */
export async function preventSleep(
	kind: SleepKind,
	reason?: string,
): Promise<Result<number, NativeError>> {
	return call<number>("power", "preventSleep", reason === undefined ? { kind } : { kind, reason });
}

/** Releases an assertion `preventSleep` answered. Fails with `not-found` for an id the app does not hold. */
export async function allowSleep(id: number): Promise<Result<void, NativeError>> {
	return call("power", "allowSleep", { id });
}

/** The power source, battery, thermal pressure, Low Power Mode, idle time and lock state. */
export async function state(): Promise<Result<PowerState, NativeError>> {
	return call<PowerState>("power", "state");
}
