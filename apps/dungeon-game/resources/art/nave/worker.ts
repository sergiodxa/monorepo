/**
 * Carves the great statues on a thread of its own, one message for each, so opening a game never waits for
 * a statue the player may not see for a while.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pixels } from "../sprite";

import { handOver } from "../packing";

import type { StatueId } from "./statues";

import { paintStatue } from "./statues";

/** A great statue once it is painted. */
export interface Delivery {
	id: StatueId;
	pixels: Pixels;
}

addEventListener("message", ({ data: ids }: MessageEvent<ReadonlyArray<StatueId>>) => {
	for (let id of ids) {
		let pixels = paintStatue(id);
		let transfer = handOver([pixels]);
		postMessage({ id, pixels } satisfies Delivery, { transfer });
	}
});
