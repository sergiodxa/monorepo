/**
 * The light inside a fallen champion, let out at once with the pieces of its body. One of the marks a blow
 * leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { FIRE, animate, rays, ring } from "../effect";

import { BLOW } from "./blow";
import { BLOW_RADIUS } from "./blow-radius";
import { debris } from "./debris";

/** The light inside a fallen champion, let out at once with the pieces of its body. */
export const burst = animate(BLOW, FIRE, (effect, frame) => {
	let share = frame / (BLOW.frames - 1);
	effect.mark(ring(BLOW_RADIUS * (0.6 + share * 0.4), 4 - share * 3, share < 0.5 ? "f" : "r", 1));
	if (frame < 2) effect.mark(ball(0, 0, 13 - frame * 5, 11 - frame * 4, "w"));
	if (frame < 3) effect.mark(...rays(12, 8 + frame * 4, 17 + frame, 1.6 - frame * 0.4, "f"));
	if (frame > 0) effect.draw(...debris(12, share, frame < 3 ? "wfr" : "rR"));
});
