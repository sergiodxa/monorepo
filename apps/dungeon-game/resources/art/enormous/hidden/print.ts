/**
 * The print of something heavy. One of the enormous things of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Enormous } from "../shading";

import { Sketch } from "../../sketch";

import { pressed } from "./pressed";
import { RELIEF } from "./relief";
import { WALL } from "./wall";

/** The ridges of the skin of a fingertip as large as the wall, around a middle that is a little to one side. */
function drawPrint(): Sketch {
	return new Sketch(WALL.height, WALL.width).each((x, y) => {
		let [across, down] = [(x - 160) / 150, (y - 100) / 92];
		let edge = Math.hypot(across, down);
		if (edge > 1) return null;
		let aside = (x - 168 - (y - 60) * 0.35) * 0.62 + Math.sin(y * 0.09) * 1.5;
		let over = Math.min(0, y - 60 + Math.sin(x * 0.05) * 3);
		let spread = Math.max(0, y - 60) * Math.sign(aside) * Math.min(1, Math.abs(aside) / 40) * 0.35;
		let far = Math.hypot(aside + spread, over);
		let ridge = Math.sin((far * Math.PI * 2) / 8.5);
		return pressed(ridge * Math.min(1, (1 - edge) * 5), x, y);
	});
}

/** The print of something heavy. */
export const print: Enormous = { draw: drawPrint, palette: RELIEF };
