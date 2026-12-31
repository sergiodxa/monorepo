/**
 * An eyelid shut in the wall. One of the enormous things of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Enormous } from "../shading";

import { Sketch } from "../../sketch";

import { pressed } from "./pressed";
import { RELIEF } from "./relief";
import { WALL } from "./wall";

/** Where the lid of the eye meets its lower edge, by the column. */
function lashLine(x: number): number {
	let across = (x - 160) / 138;
	return 42 + (1 - across * across) * 30 - across * 5;
}

/** An eye that is shut, as wide as the wall: its lid, the crease over it and its lashes. */
function drawEyelid(): Sketch {
	return new Sketch(WALL.height, WALL.width).each((x, y) => {
		let across = (x - 160) / 138;
		if (Math.abs(across) >= 1) return null;
		let line = lashLine(x);
		let arch = Math.sqrt(1 - across * across);
		let lid = line - arch * 52;
		let below = y - line;
		if (Math.abs(below) < 2.4 * arch + 0.6) return pressed(-1, x, y);
		let root = x - across * below * (1.1 + below * 0.03);
		let lash = Math.abs((root % 30) - 15);
		let long = 9 + arch * 9;
		if (below > 0 && below < long && lash < 1.6 * (1 - below / long) + 0.6)
			return pressed(-0.9, x, y);
		if (below > 0) return below < 16 * arch ? pressed(0.3 - below * 0.02, x, y) : null;
		if (Math.abs(y - lid) < 1.8) return pressed(-0.85, x, y);
		if (y > lid && y < lid + 5) return pressed(-0.3, x, y);
		if (y < lid) return y > lid - 5 ? pressed(0.4, x, y) : null;
		let bulge = (y - lid) / (line - lid);
		return pressed(0.95 - Math.abs(bulge - 0.42) * 2.4 - Math.abs(across) * 0.5, x, y);
	});
}

/** An eyelid shut in the wall. */
export const eyelid: Enormous = { draw: drawEyelid, palette: RELIEF };
