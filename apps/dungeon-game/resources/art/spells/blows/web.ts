/**
 * A web that opens over the floor. One of the marks a blow leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate } from "../effect";
import { SILK } from "../shots/web";

import { BLOW } from "./blow";
import { BLOW_RADIUS } from "./blow-radius";
import { drawWeb } from "./draw-web";

/** A web that opens over the floor. */
export const web = animate(BLOW, SILK, (effect, frame) => {
	let far = BLOW_RADIUS * [0.4, 0.75, 1, 1, 1][frame]!;
	drawWeb(effect, far, frame > 2 ? "S" : "w");
});
