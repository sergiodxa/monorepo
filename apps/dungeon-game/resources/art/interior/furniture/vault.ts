/**
 * The vault of the bank.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

/** The door of the vault: a wheel of steel in a round frame with bolts. */
function drawVault(): Sketch {
	return new Sketch(TILE * 2, TILE * 2).each((x, y) => {
		let [across, down] = [x - 31.5, y - 31.5];
		let far = Math.hypot(across, down);
		let light = (across + down) / (far + 1);
		if (far > 31) return null;
		if (far > 30 || (far > 23 && far < 24.4)) return "0";
		if (far > 24) {
			let turn = ((Math.atan2(down, across) / Math.PI) * 6 + 12) % 1;
			if (Math.abs(turn - 0.5) < 0.16 && Math.abs(far - 27) < 2) return far > 27.8 ? "w" : "u";
			return band(
				light,
				[
					[-0.4, "6"],
					[0.6, "7"],
				],
				"8",
			);
		}
		let turn = Math.atan2(down, across);
		if (far < 4) return far < 2.6 ? "u" : "w";
		if (Math.abs(far - 12) < 1.7) return Math.abs(far - 12) < 0.9 ? "v" : "w";
		if (far < 15 && Math.abs(Math.sin(turn * 2)) * far < 1.6) return "v";
		return band(
			light + (grain(x >> 1, y >> 1, 242) - 0.5) * 0.3,
			[
				[-0.5, "U"],
				[0.2, "V"],
				[0.8, "W"],
			],
			"X",
		);
	});
}

/** The door, shut. */
export const VAULT: Bitmap = drawn(drawVault(), TOWN_PALETTE);
