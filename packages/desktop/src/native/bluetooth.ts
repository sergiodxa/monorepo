/**
 * The Bluetooth radio's state and a timed scan for nearby Bluetooth Low Energy devices.
 * Every call fails with `undeclared` unless the config declares `permissions.bluetooth`,
 * and the first one asks the user.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** The radio's state; `unauthorized` means the user refused the app Bluetooth. */
export type BluetoothState = "on" | "off" | "unauthorized" | "unsupported" | "resetting";

/** A device seen advertising during a scan. */
export interface BluetoothDevice {
	/** This Mac's id for the device, stable while the app runs. */
	id: string;
	/** The advertised name, `null` for a device that sends none. */
	name: string | null;
	/** Signal strength in dBm; closer to 0 is nearer. */
	rssi: number;
}

/** What `scan` takes. */
export interface ScanOptions {
	/**
	 * How long to listen, from 1 to 60.
	 * @default 5
	 */
	seconds?: number;
	/** Service UUIDs a device must advertise; every device without them. */
	services?: string[];
}

/** The radio's state, asking for permission first when undecided. */
export async function state(): Promise<Result<BluetoothState, NativeError>> {
	return call<BluetoothState>("bluetooth", "state");
}

/**
 * Listens for `seconds` and answers every device heard, strongest signal first. Fails
 * with `off`, `denied` or `unsupported` when the radio cannot scan, and `busy` while
 * another scan runs.
 */
export async function scan(
	options: ScanOptions = {},
): Promise<Result<BluetoothDevice[], NativeError>> {
	return call<BluetoothDevice[]>("bluetooth", "scan", { ...options });
}
