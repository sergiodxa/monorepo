/**
 * The handshake every engine version answers the same way, forever: the page says `hello` and the
 * worker answers `ready` with its engine version, protocol version and features, so the page picks
 * the adapter for that protocol before any other message crosses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ClientMessage } from "./protocol";

import { SimulationHost } from "./host";
import { PROTOCOL_VERSION } from "./protocol";

/** The page's first message to any engine. */
export interface HelloMessage {
	type: "hello";
}

/** An engine's answer to `hello`, the one message whose shape no protocol version changes. */
export interface ReadyMessage {
	type: "ready";
	/** The archived version this build was frozen as, or `dev` for a build of the working tree. */
	engine: string;
	protocol: number;
	features: string[];
}

/**
 * This build's engine version. An archived build is compiled with `CIVITAS_ENGINE` set to the
 * version it was frozen as; every other build of the working tree reports `dev`.
 */
export const ENGINE_VERSION: string = import.meta.env.CIVITAS_ENGINE ?? "dev";

/** Optional abilities; the page offers one only to games whose engine reports it. */
export const ENGINE_FEATURES: ReadonlyArray<string> = [
	"diagnostics",
	"history",
	"flood-risk",
	"save-bytes",
	"land-value",
];

/** A dedicated worker's global scope, as the engine uses it. */
export interface WorkerScope {
	postMessage(message: unknown, transfer?: Transferable[]): void;
	onmessage: ((event: MessageEvent<unknown>) => void) | null;
}

/**
 * Serves one simulation on `scope`: answers `hello` with this engine's identity and hands every
 * other message to a `SimulationHost`.
 */
export function serve(scope: WorkerScope, engine: string = ENGINE_VERSION): SimulationHost {
	let host = new SimulationHost(
		(message, transfer) => scope.postMessage(message, transfer),
		undefined,
		engine,
	);
	scope.onmessage = (event) => {
		let message = event.data as HelloMessage | ClientMessage;
		if (message.type !== "hello") return host.handle(message);
		let ready: ReadyMessage = {
			type: "ready",
			engine,
			protocol: PROTOCOL_VERSION,
			features: [...ENGINE_FEATURES],
		};
		scope.postMessage(ready);
	};
	return host;
}
