/**
 * Carves the great statues on a thread of its own, one message for each, so opening a game never waits for
 * a church the character may not visit for a while.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "~/app/services/game/types";

import type { Pixels } from "../sprite";

import { handOver } from "../packing";

import { paintStatue } from "./statues";

/** A great statue once it is painted. */
export interface Delivery {
	god: GodId;
	pixels: Pixels;
}

addEventListener("message", ({ data: gods }: MessageEvent<ReadonlyArray<GodId>>) => {
	for (let god of gods) {
		let pixels = paintStatue(god);
		let transfer = handOver([pixels]);
		postMessage({ god, pixels } satisfies Delivery, { transfer });
	}
});
