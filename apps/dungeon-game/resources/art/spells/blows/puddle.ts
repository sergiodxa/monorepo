/**
 * A puddle of venom on the floor, with bubbles that open and burst. One of the marks a blow leaves on the
 * floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, around, patch, ring, scatter } from "../effect";
import { VENOM } from "../shots/venom";

import { BLOW_RADIUS } from "./blow-radius";
import { PATCH } from "./patch";

/** A puddle of venom on the floor, with bubbles that open and burst. */
export const puddle = animate(PATCH, VENOM, (effect, frame) => {
	effect.mark(patch(BLOW_RADIUS, "P", "Q"));
	for (let index = 0; index < 7; index++) {
		let share = (frame / 4 + scatter(index, 2)) % 1;
		let [x, y] = around(index / 7, BLOW_RADIUS * (0.25 + scatter(index, 4) * 0.5));
		if (share < 0.75) effect.draw(ball(x, y, 1 + share * 2.4, 1 + share * 2.2, "pP"));
		else effect.mark(ring(3, 0.6, "p", 1));
	}
});
