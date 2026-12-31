/**
 * Pieces thrown up around a blow, higher at its middle and lower as they fall. Shared by the marks a blow
 * leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { ball } from "../../creatures/figure";
import { around, scatter } from "../effect";

import { BLOW_RADIUS } from "./blow-radius";

/** Pieces thrown up around a blow, higher at its middle and lower as they fall. */
export function debris(count: number, share: number, tones: string): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let [x, y] = around(index / count + scatter(index, 7) * 0.1, BLOW_RADIUS * (0.3 + share * 0.7));
		let up = Math.sin(Math.min(1, share * 1.1) * Math.PI) * (8 + scatter(index, 8) * 12);
		let size = (1 + scatter(index, 9) * 1.6) * (1.1 - share * 0.6);
		return ball(x, y * 0.8 - up, size, size * 0.9, tones);
	});
}
