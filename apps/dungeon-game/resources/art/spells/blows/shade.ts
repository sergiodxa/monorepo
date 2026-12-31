/**
 * Shadow that spills out of the middle and closes over the mark. One of the marks a blow leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DARKNESS, animate, patch, puffs, rays } from "../effect";

import { BLOW } from "./blow";
import { BLOW_RADIUS } from "./blow-radius";

/** Shadow that spills out of the middle and closes over the mark. */
export const shade = animate(BLOW, DARKNESS, (effect, frame) => {
	let share = frame / (BLOW.frames - 1);
	let far = BLOW_RADIUS * (0.35 + share * 0.4);
	effect.mark(patch(BLOW_RADIUS * (0.6 + share * 0.4), "G", "d"));
	effect.draw(...puffs(8, far, 7.4 - share * 3, "VKK", frame * 0.12));
	if (frame < 3) effect.mark(...rays(6, 5, 13 + frame * 2, 1.2, "p", frame * 0.2));
});
