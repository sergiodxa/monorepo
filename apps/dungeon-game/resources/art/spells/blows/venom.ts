/**
 * Venom that splashes as it lands. One of the marks a blow leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, patch } from "../effect";
import { VENOM } from "../shots/venom";

import { BLOW } from "./blow";
import { BLOW_RADIUS } from "./blow-radius";
import { debris } from "./debris";

/** Venom that splashes as it lands. */
export const venom = animate(BLOW, VENOM, (effect, frame) => {
	let share = frame / (BLOW.frames - 1);
	effect.mark(patch(BLOW_RADIUS * (0.5 + share * 0.45), "d", "Q"));
	effect.draw(...debris(10, share, "pPQ"));
	if (frame < 2) effect.draw(ball(0, -3, 8 - frame * 3, 7 - frame * 3, "pPQ"));
});
