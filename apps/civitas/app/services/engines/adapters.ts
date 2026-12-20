/**
 * The page's adapters, one per protocol version an archived engine speaks. Each translates the
 * page's current messages into that version's and back, so the page is written once against the
 * newest protocol and still drives every engine a save may name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { ClientMessage, WorkerMessage } from "~/app/services/simulation/protocol";

import { PROTOCOL_VERSION } from "~/app/services/simulation/protocol";

import { EngineError } from "./catalog";

/** How the page talks to engines of one protocol version. */
export interface ProtocolAdapter {
	protocol: number;
	/** The page's message as this protocol writes it. */
	toWorker(this: void, message: ClientMessage): unknown;
	/** This protocol's message as the page reads it, or null for one the page has no use for. */
	fromWorker(this: void, message: unknown): WorkerMessage | null;
}

/** The newest protocol, which the page speaks natively; a repeated `ready` is dropped. */
const CURRENT: ProtocolAdapter = {
	protocol: PROTOCOL_VERSION,
	toWorker: (message) => message,
	fromWorker(message) {
		let { type } = message as { type: string };
		return type === "ready" ? null : (message as WorkerMessage);
	},
};

/** Every protocol the page speaks, by version. */
export const ADAPTERS: ReadonlyMap<number, ProtocolAdapter> = new Map([
	[CURRENT.protocol, CURRENT],
]);

/** The adapter for `protocol`, refused when the page no longer speaks it. */
export function adapterFor(protocol: number): Result<ProtocolAdapter, EngineError> {
	let adapter = ADAPTERS.get(protocol);
	if (adapter !== undefined) return success(adapter);
	return failure(
		new EngineError("unsupported-protocol", `The page speaks no engine protocol ${protocol}`),
	);
}
