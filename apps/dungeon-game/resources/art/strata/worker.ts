/**
 * Paints the strata on a thread of its own, one for each message, so taking the stairs never waits for
 * them. The numbers are handed over whole, which costs the page no copy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { handOver } from "../packing";

import type { PaintedStratum, StratumLook } from "./paint";

import { knownLook, paintStratum } from "./paint";

/** What the page asks for, with the name it knows the stratum by. */
export interface Order {
	name: string;
	look: StratumLook;
}

/** A stratum once it is painted. */
export interface Delivery {
	name: string;
	painted: PaintedStratum;
}

addEventListener("message", async ({ data }: MessageEvent<Order>) => {
	let { name } = data;
	let look = knownLook(data.look);
	if (look === null) return;
	let painted = await paintStratum(look);
	let { carpet, floor, grounds, sheet, vein, ways } = painted;
	let glows = floor === null ? [vein] : [vein, floor];
	let pictures = [
		sheet.pixels,
		...glows.flatMap(({ glow, reach }) => [glow, reach]),
		...Object.values(ways),
		...(carpet === null ? [] : [carpet]),
	];
	let swatches = grounds === null ? [] : [...grounds.others, grounds.path];
	let transfer = [...handOver(pictures), ...swatches.map(({ data: { buffer } }) => buffer)];
	postMessage({ name, painted } satisfies Delivery, { transfer });
});
