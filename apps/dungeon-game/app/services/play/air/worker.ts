/**
 * Renders the beds of the air on a thread of its own, one for each message, so no frame of the game waits
 * for them. The samples are handed over whole, at no cost to the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bed } from "./beds";

import { bedNamed, renderBed } from "./beds";

/** A bed once it is ready to play. */
export interface Rendered {
	bed: Bed;
	samples: Float32Array<ArrayBuffer>;
}

addEventListener("message", ({ data }: MessageEvent<Bed>) => {
	let bed = bedNamed(data);
	if (bed === null) return;
	let samples = new Float32Array(renderBed(bed));
	postMessage({ bed, samples } satisfies Rendered, { transfer: [samples.buffer] });
});
