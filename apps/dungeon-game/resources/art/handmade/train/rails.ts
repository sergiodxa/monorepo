/**
 * The rails the train left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { grain } from "../../sketch";
import { Sculpture, panel, rod, turned } from "../sculpture";

import { MATERIALS } from "./parts";

/** How far down the rails are at a point along them: straight from the door, and then bent where the train left them. */
function railAt(x: number): number {
	let bent = Math.max(0, x - 170) / 150;
	return 40 + bent * bent * 62;
}

/** Draws the rails from the door to where they end, broken. */
export function drawRails(): Bitmap {
	let drawing = new Sculpture(11, 5, MATERIALS);
	for (let sleeper = 0; sleeper < 13; sleeper++) {
		let x = 12 + sleeper * 26;
		if (sleeper === 5 || sleeper === 9) continue;
		let y = railAt(x);
		let askew = sleeper > 6 ? (grain(sleeper, 3, 5) - 0.5) * 40 : (grain(sleeper, 3, 5) - 0.5) * 6;
		let beam = panel(
			{ x: x - 6, y: y - 10 },
			12,
			48,
			(across) => 0.62 - across * 0.03 - grain(sleeper, 1, 8) * 0.2,
		);
		drawing.add("wood", turned(beam, { x, y: y + 14 }, askew));
	}
	for (let rail of [0, 26]) {
		let end = rail === 0 ? 322 : 292;
		let isMissing = (x: number) => rail === 26 && x > 128 && x < 158;
		drawing.add("iron", (x, y) => {
			let off = y - railAt(x) - rail;
			return x > end || isMissing(x) || off < 0 || off >= 6 ? null : 0.98 - off * 0.13;
		});
	}
	drawing.add("iron", rod({ x: 126, y: 84 }, { x: 160, y: 104 }, 3));
	return drawing.bitmap();
}
