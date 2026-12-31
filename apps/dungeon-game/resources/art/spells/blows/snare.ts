/**
 * A rope that falls open on the floor, with the dust it lifts. One of the marks a blow leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, ring } from "../effect";

import { BLOW } from "./blow";
import { BLOW_RADIUS } from "./blow-radius";
import { debris } from "./debris";
import { EARTH } from "./earth-colors";

/** A rope that falls open on the floor, with the dust it lifts. */
export const snare = animate(BLOW, EARTH, (effect, frame) => {
	let share = frame / (BLOW.frames - 1);
	let far = BLOW_RADIUS * (0.35 + share * 0.55);
	effect.mark(ring(far, 2.4 - share * 1.6, share < 0.6 ? "d" : "D", 0.8));
	if (frame < 3) effect.draw(ring(BLOW_RADIUS * (0.8 - share * 0.4), 1.8, "w", 0.7, 12, share));
	if (frame > 0) effect.draw(...debris(6, share, "ab"));
});
