/**
 * Shallow water with a glint that comes and goes. One of the things a breath leaves behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { WATER, animate, patch, ring } from "../effect";

import { LYING } from "./lying";
import { RADIUS } from "./radius";

/** Shallow water with a glint that comes and goes. */
export const puddle = animate(LYING, WATER, (effect, frame) => {
	effect.mark(patch(RADIUS, "G", "g"));
	effect.mark(ring(5 + frame * 3, 0.9, "h", 0.8, 5, frame * 0.07));
	effect.mark(ball(-7, -7, 4 - (frame % 2), 1.2, "h"));
});
