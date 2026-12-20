/**
 * The simulation's Web Worker entry: one `SimulationHost` answering the page's messages, so
 * every rule and every tick runs off the main thread and the page only draws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ClientMessage, WorkerMessage } from "./protocol";

import { SimulationHost } from "./host";

/** The page's end of the channel, as a dedicated worker sees it. */
const SCOPE = self as unknown as {
	postMessage(message: WorkerMessage): void;
	onmessage: ((event: MessageEvent<ClientMessage>) => void) | null;
};

const HOST = new SimulationHost((message) => SCOPE.postMessage(message));

SCOPE.onmessage = (event) => HOST.handle(event.data);
