/**
 * An arrow that hits, in three frames.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Sprite } from "@sdxc/pixel-art/sprite";

import { LIGHT, plot } from "./plot";

/** A moment of the hit, for an arrow that flew to the right. */
function hit(step: 0 | 1 | 2) {
	return plot(21, 21, LIGHT, (x, y) => {
		let far = Math.hypot(x, y);
		let isRay = Math.min(Math.abs(x), Math.abs(y), Math.abs(Math.abs(x) - Math.abs(y))) < 1;
		if (step === 0 && far < 2.5) return "white";
		if (step === 0) return far < 6 && isRay ? "yellow" : null;
		if (!isRay || x > 7) return null;
		let start = step === 1 ? 4 : 7.5;
		if (far < start || far > start + (step === 1 ? 5 : 3)) return null;
		if (step === 2) return "orange";
		return far < 6.5 ? "white" : "yellow";
	});
}

/** A spark that opens, and splinters that fall. */
export const ARROW_HIT = new Sprite({ frames: { spark: hit(0), opens: hit(1), falls: hit(2) } });
