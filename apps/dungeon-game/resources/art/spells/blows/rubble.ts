/**
 * Rocks that fall and break on the floor. One of the marks a blow leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate } from "../effect";
import { STONE } from "../shots/stone";

import { BLOW } from "./blow";
import { pound } from "./pound";

/** Rocks that fall and break on the floor. */
export const rubble = animate(BLOW, STONE, (effect, frame) => {
	pound(effect, frame, 13);
	if (frame < 2)
		effect.draw(ball(-3, -3, 8, 7, "abc"), ball(6, 1, 5, 4.4, "abc"), ball(-9, 3, 4, 3.4, "bc"));
});
