/**
 * The picture on the floor, with holes where stones are missing and eyes that light up now and then. One of
 * the effects of the Temple.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../../creatures/figure";

import { writtenOf } from "../../../bitmap";
import { animate } from "../../../spells/effect";

import { MOSAIC, STONES } from "./mosaic";

/** The stones as rows, since the floor asks for one at each of its pixels. */
const ROWS = writtenOf(MOSAIC).grid;

/** The stones of the picture, three pixels each with the joint between them. */
function picture(isLit: boolean): Shape {
	return (x, y) => {
		let [across, down] = [Math.floor(x + 15), Math.floor(y + 24)];
		let key = ROWS[Math.floor(down / 3)]?.[Math.floor(across / 3)];
		if (across < 0 || key === undefined) return null;
		if (across % 3 === 2 || down % 3 === 2) return "o";
		if (key === "x" && !isLit) return "b";
		return key === "g" && (across * 5 + down * 3) % 7 < 2 ? "G" : key;
	};
}

/** The picture on the floor, with holes where stones are missing and eyes that light up now and then. */
export const effectsPicture = animate(
	{ width: 34, height: 38, anchor: [17, 28], frames: 8, rate: 3, loops: true },
	STONES,
	(effect, frame) => effect.mark(picture(frame > 5)),
);
