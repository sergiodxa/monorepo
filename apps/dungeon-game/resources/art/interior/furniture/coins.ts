/**
 * The coins on the counter of the bank.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

/** Piles of coins, with one that rolled away. */
function drawCoins(): Sketch {
	let sketch = new Sketch();
	for (let [left, count] of [
		[4, 4],
		[13, 6],
		[22, 3],
	] as const) {
		for (let coin = 0; coin < count; coin++) {
			let y = 25 - coin * 3;
			sketch
				.fill(left - 1, y - 1, 9, 5, "0")
				.fill(left, y, 7, 3, "v")
				.fill(left, y, 7, 1, "u")
				.fill(left + 5, y + 1, 2, 2, "w");
		}
	}
	return sketch;
}

/** The piles of coins. */
export const COINS: Bitmap = drawn(drawCoins(), TOWN_PALETTE);
