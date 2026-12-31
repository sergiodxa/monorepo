/**
 * The flash of the last hit of a chain, in four frames.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Sprite } from "@sdxc/pixel-art/sprite";

import { LIGHT, plot } from "./plot";

/** The star at a step. */
function star(step: 0 | 1 | 2 | 3) {
	return plot(57, 57, LIGHT, (x, y) => {
		let [long, short, core] = (
			[
				[14, 9, 7],
				[27, 15, 8],
				[28, 11, 4],
				[28, 0, 0],
			] as const
		)[step]!;
		let far = Math.hypot(x, y);
		let straight = Math.min(Math.abs(x), Math.abs(y));
		let slanted = Math.abs(Math.abs(x) - Math.abs(y)) / Math.SQRT2;
		let ray = Math.max(
			(1 - far / long) * [5, 5, 3, 1.8][step]! - straight,
			short === 0 ? -1 : (1 - far / short) * 4 - slanted,
			core - far,
		);
		if (step === 3 && far < 12) return null;
		if (ray <= 0) return null;
		if (ray > 1.6) return "white";
		return ray > 0.8 ? "yellow" : "orange";
	});
}

/** A star that bursts, opens in a cross and thins out. */
export const FINISHER_FLASH = new Sprite({
	frames: { bursts: star(0), opens: star(1), crosses: star(2), thins: star(3) },
});
