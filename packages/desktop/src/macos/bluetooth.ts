/**
 * Bluetooth Low Energy through Core Bluetooth: the radio's state, a timed scan for nearby
 * devices, and a connection that reads, writes and subscribes to a device's characteristics.
 * Needs `permissions.bluetooth`: ask with `permissions.request("bluetooth")` first, since every
 * call fails with `prompt` until the user decided.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DurationInput } from "@sdxc/duration";
import type { Result } from "@sdxc/result";

import { toMs } from "@sdxc/duration";
import { failure, isFailure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";

import { base64ToBuffer, bytesToBase64 } from "../base64.js";

import { NativeError, call } from "./call.js";
import { on } from "./events.js";

/** The radio's state. A refused permission fails the call with `denied` instead. */
export type BluetoothState = "on" | "off" | "unsupported" | "resetting";

/** A device heard advertising during a scan, merged from its advertisement and scan response. */
export interface BluetoothDevice {
	/** This Mac's id for the device, which `connect` takes. */
	id: string;
	/** The device's name, `null` for one that sends none. */
	name: string | null;
	/** Signal strength in dBm, closer to 0 when nearer; `null` when Core Bluetooth had no reading. */
	rssi: number | null;
	/** The service UUIDs it advertises, uppercase as Core Bluetooth writes them. */
	services: string[];
	/** The advertised manufacturer bytes; the first two are the company identifier, little-endian. */
	manufacturerData: Uint8Array | null;
	/** The advertised transmit power in dBm, which with `rssi` estimates distance. */
	txPower: number | null;
	/** Whether the device accepts connections. */
	connectable: boolean;
}

/** Aborting fails the call with `aborted` and ends the native work it started. */
export interface Cancellable {
	signal?: AbortSignal;
}

/** What `scan` takes. */
export interface ScanOptions extends Cancellable {
	/**
	 * How long to listen, from 1 to 60 seconds; a longer one stops at 60.
	 * @default "5 seconds"
	 */
	duration?: DurationInput;
	/** Hears only devices that advertise one of these service UUIDs, such as `"180D"`. */
	services?: string[];
}

/** What `connect` takes. Aborting `signal` after it connected disconnects the device. */
export interface ConnectOptions extends Cancellable {
	/**
	 * How long to wait for the device before failing with `timeout`.
	 * @default "15 seconds"
	 */
	timeout?: DurationInput;
}

/** What a characteristic supports, from its GATT properties. */
export type CharacteristicProperty =
	| "read"
	| "write"
	| "writeWithoutResponse"
	| "notify"
	| "indicate"
	| "broadcast";

/** A value a device exposes inside a service. */
export interface Characteristic {
	uuid: string;
	properties: CharacteristicProperty[];
}

/** A group of characteristics a connected device offers, such as Heart Rate (`180D`). */
export interface Service {
	uuid: string;
	characteristics: Characteristic[];
}

/** What `write` takes. */
export interface WriteOptions extends Cancellable {
	/**
	 * Sends without waiting for the device to confirm, for a characteristic that allows it.
	 * @default false when the characteristic supports `write`
	 */
	withoutResponse?: boolean;
}

/**
 * A connected device. Every characteristic is named by its service's UUID and its own, and
 * a call on a disconnected device fails with `closed`. Calls on one characteristic run in order.
 */
export interface Peripheral {
	readonly id: string;
	readonly name: string | null;
	/** Settles once the device disconnects: `null` when asked to, else why it dropped. */
	readonly closed: Promise<NativeError | null>;
	/** Every service the device offers, with its characteristics. */
	services(options?: Cancellable): Promise<Result<Service[], NativeError>>;
	/** The characteristic's current value; fails with `unsupported` when it cannot be read. */
	read(
		service: string,
		characteristic: string,
		options?: Cancellable,
	): Promise<Result<Uint8Array, NativeError>>;
	/** Writes `value`; fails with `invalid` when it is longer than the device accepts. */
	write(
		service: string,
		characteristic: string,
		value: Uint8Array,
		options?: WriteOptions,
	): Promise<Result<void, NativeError>>;
	/**
	 * Every value the device notifies or indicates, until `signal` aborts, the loop breaks or
	 * the device disconnects; the last subscriber to leave turns notifications off.
	 */
	subscribe(
		service: string,
		characteristic: string,
		options?: Cancellable,
	): Promise<Result<AsyncIterable<Uint8Array>, NativeError>>;
	/** The connection's signal strength in dBm, read now. */
	rssi(options?: Cancellable): Promise<Result<number, NativeError>>;
	/** Disconnects; disconnecting a disconnected device succeeds. */
	disconnect(): Promise<Result<void, NativeError>>;
}

/** One `bluetooth-value` event: a value for the subscription `subscription`, as base64. */
export interface BluetoothValueEvent {
	subscription: string;
	value: string;
}

/** One `bluetooth-disconnect` event: the device `peripheral` dropped, with why, or `null` when asked to. */
export interface BluetoothDisconnectEvent {
	peripheral: string;
	error: string | null;
}

/** How long `scan` listens without a `duration`. */
const SCAN_DURATION: DurationInput = "5 seconds";

/** How long `connect` waits without a `timeout`. */
const CONNECT_TIMEOUT: DurationInput = "15 seconds";

/** A 16-bit or 32-bit short UUID, or a full 128-bit one; Core Bluetooth ends the app on anything else. */
const BLUETOOTH_UUID =
	/^(?:[0-9a-f]{4}|[0-9a-f]{8}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/**
 * The radio's state, read without asking. Fails with `prompt` until the user decided, so ask
 * with `permissions.request("bluetooth")` first, and with `denied` once they refused.
 *
 * @example if (isFailure(radio) && radio.error.code === "prompt") await permissions.request("bluetooth");
 */
export async function state(): Promise<Result<BluetoothState, NativeError>> {
	return call<BluetoothState>("bluetooth", "state");
}

/** A device as Swift sends it, with its manufacturer bytes in base64. */
interface WireDevice extends Omit<BluetoothDevice, "manufacturerData"> {
	manufacturerData: string | null;
}

/**
 * Listens for `duration` and answers every device heard, strongest signal first. Fails with
 * `prompt` or `denied` like `state`, `off`, `unsupported` or `resetting` when the radio cannot
 * scan, `busy` while another scan runs, `invalid` for a malformed service UUID, and `aborted`.
 *
 * @example let nearby = await bluetooth.scan({ duration: "3 seconds", signal: ctx.request.signal });
 */
export async function scan(
	options: ScanOptions = {},
): Promise<Result<BluetoothDevice[], NativeError>> {
	let { signal, duration = SCAN_DURATION, services = [] } = options;
	let malformed = invalidUUID(services);
	if (malformed !== null) return failure(malformed);
	let args = { duration: toMs(duration), services };
	let heard = await call<WireDevice[]>("bluetooth", "scan", args, { signal });
	if (isFailure(heard)) return heard;
	return success(
		heard.data.map((device) => ({
			...device,
			manufacturerData: device.manufacturerData === null ? null : bytes(device.manufacturerData),
		})),
	);
}

/**
 * Connects to the device `id` from a scan, or one this Mac connected to before. Fails with
 * `not-found` for an id Core Bluetooth does not know, `busy` while another connect to it
 * runs, `timeout`, `failed`, `aborted`, and the radio failures of `scan`.
 *
 * @example let heart = await bluetooth.connect(device.id, { signal: ctx.request.signal });
 */
export async function connect(
	id: string,
	options: ConnectOptions = {},
): Promise<Result<Peripheral, NativeError>> {
	let { signal, timeout = CONNECT_TIMEOUT } = options;
	let args = { peripheral: id, timeout: toMs(timeout) };
	let opened = await call<{ name: string | null }>("bluetooth", "connect", args, { signal });
	if (isFailure(opened)) return opened;
	return success(createPeripheral(id, opened.data.name, signal));
}

/** The {@link Peripheral} for the connected device `id`, which `signal` disconnects. */
function createPeripheral(
	id: string,
	name: string | null,
	signal: AbortSignal | undefined,
): Peripheral {
	let gone = new AbortController();
	let settle: (error: NativeError | null) => void = () => {};
	let closed = new Promise<NativeError | null>((resolve) => (settle = resolve));
	on(
		"bluetooth-disconnect",
		(event) => {
			if (event.peripheral !== id) return;
			settle(event.error === null ? null : new NativeError(event.error, `${id} disconnected.`));
			gone.abort();
		},
		{ signal: gone.signal },
	);
	let disconnect = () => call("bluetooth", "disconnect", { peripheral: id });
	if (signal?.aborted) void disconnect();
	signal?.addEventListener("abort", () => void disconnect(), { once: true, signal: gone.signal });
	return {
		id,
		name,
		closed,
		services: (options = {}) =>
			call<Service[]>("bluetooth", "services", { peripheral: id }, { signal: options.signal }),
		read: (service, characteristic, options = {}) =>
			readValue({ peripheral: id, service, characteristic }, options),
		write: (service, characteristic, value, options = {}) =>
			writeValue({ peripheral: id, service, characteristic }, value, options),
		subscribe: (service, characteristic, options = {}) =>
			subscribe({ peripheral: id, service, characteristic }, gone.signal, options),
		rssi: (options = {}) =>
			call<number>("bluetooth", "rssi", { peripheral: id }, { signal: options.signal }),
		disconnect,
	};
}

/** Which characteristic of which connected device a call acts on. */
interface Target extends Record<string, unknown> {
	peripheral: string;
	service: string;
	characteristic: string;
}

/** Reads one value, decoding the base64 Swift answers. */
async function readValue(
	target: Target,
	options: Cancellable,
): Promise<Result<Uint8Array, NativeError>> {
	let malformed = invalidUUID([target.service, target.characteristic]);
	if (malformed !== null) return failure(malformed);
	let value = await call<string>("bluetooth", "read", target, { signal: options.signal });
	return isFailure(value) ? value : success(bytes(value.data));
}

/** Writes one value as base64, sending `response` only when the caller chose. */
async function writeValue(
	target: Target,
	value: Uint8Array,
	options: WriteOptions,
): Promise<Result<void, NativeError>> {
	let malformed = invalidUUID([target.service, target.characteristic]);
	if (malformed !== null) return failure(malformed);
	let args: Record<string, unknown> = { ...target, value: bytesToBase64(value) };
	if (options.withoutResponse !== undefined) args.response = !options.withoutResponse;
	return call("bluetooth", "write", args, { signal: options.signal });
}

/** Values received and not yet read, and how a waiting reader is woken. */
interface Inbox {
	values: Uint8Array[];
	ended: boolean;
	wake: (() => void) | null;
}

/**
 * Turns notifications on for `target` and answers the values as an iterable that ends when
 * the caller's signal aborts, the loop breaks, or `gone` aborts on disconnect.
 */
async function subscribe(
	target: Target,
	gone: AbortSignal,
	options: Cancellable,
): Promise<Result<AsyncIterable<Uint8Array>, NativeError>> {
	let malformed = invalidUUID([target.service, target.characteristic]);
	if (malformed !== null) return failure(malformed);
	let ended = new AbortController();
	follow(ended, options.signal);
	follow(ended, gone);
	let subscription = generateUUID();
	let inbox: Inbox = { values: [], ended: false, wake: null };
	let close = () => {
		inbox.ended = true;
		inbox.wake?.();
	};
	if (ended.signal.aborted) close();
	ended.signal.addEventListener("abort", close, { once: true });
	on(
		"bluetooth-value",
		(event) => {
			if (event.subscription !== subscription) return;
			inbox.values.push(bytes(event.value));
			inbox.wake?.();
		},
		{ signal: ended.signal },
	);
	let args = { ...target, subscription };
	let started = await call("bluetooth", "subscribe", args, { signal: ended.signal, ongoing: true });
	if (isFailure(started)) {
		ended.abort();
		return started;
	}
	return success(drain(inbox, () => ended.abort()));
}

/**
 * Aborts `ended` when `source` aborts, built from listeners so it runs on the WebKit of every
 * supported macOS; the listener goes once `ended` aborts.
 */
function follow(ended: AbortController, source: AbortSignal | undefined): void {
	if (source?.aborted) ended.abort(source.reason);
	source?.addEventListener("abort", () => ended.abort(source.reason), {
		once: true,
		signal: ended.signal,
	});
}

/**
 * Yields each value in `inbox` as it arrives and ends once it is closed; leaving the loop
 * early runs `stop`, which turns notifications off when no one else reads them.
 *
 * @yields The next value the device sent.
 */
async function* drain(inbox: Inbox, stop: () => void): AsyncGenerator<Uint8Array, void> {
	try {
		for (;;) {
			let value = inbox.values.shift();
			if (value !== undefined) yield value;
			else if (inbox.ended) return;
			else await new Promise<void>((resolve) => (inbox.wake = resolve));
		}
	} finally {
		stop();
	}
}

/** The `invalid` failure for the first malformed UUID in `uuids`, or `null` when all are well formed. */
function invalidUUID(uuids: string[]): NativeError | null {
	let malformed = uuids.find((uuid) => !BLUETOOTH_UUID.test(uuid));
	if (malformed === undefined) return null;
	return new NativeError("invalid", `${malformed} is not a Bluetooth UUID.`);
}

/** The bytes a base64 string from Swift carries. */
function bytes(base64: string): Uint8Array {
	return new Uint8Array(base64ToBuffer(base64));
}
