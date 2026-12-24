/**
 * Paints sheets on a thread of its own, one for each message, so a fight never waits for the ones ahead.
 * The numbers are handed over whole, which costs the page no copy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Order } from "./orders";
import type { PaintedSheet } from "./sheet";

import { paintOrder } from "./orders";

/** A sheet once it is painted, with the name it was asked by. */
export interface Delivery {
	name: string;
	painted: PaintedSheet;
}

addEventListener("message", ({ data: order }: MessageEvent<Order>) => {
	let painted = paintOrder(order);
	postMessage({ name: order.name, painted } satisfies Delivery, {
		transfer: [painted.pixels.data.buffer],
	});
});
