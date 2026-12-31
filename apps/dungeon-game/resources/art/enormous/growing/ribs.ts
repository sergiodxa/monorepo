/**
 * The ribs of something that died before there was a dungeon, across the whole wall. One of the enormous
 * things of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Enormous, Relief } from "../shading";

import { TILE, grain } from "../../sketch";
import { carve, isCrack, materialOf, round } from "../shading";

import { PERIOD } from "./measures";

/** The ribs: how far apart, how thick at the foot, and how much they lean as they rise. */
const RIB = { every: PERIOD / 3, thick: 22, lean: 40 } as const;

/** The light of a rib, which rises from the floor and curves over the room. */
const ribsAt: Relief = (x, y) => {
	let rise = (TILE * 3 - y) / (TILE * 3);
	let near = Math.floor(x / RIB.every) * RIB.every;
	for (let start of [near - RIB.every, near, near + RIB.every]) {
		let middle = start + 34 + RIB.lean * rise ** 2.1;
		let half = RIB.thick - rise * 7 + (y > 86 ? (y - 86) * 0.5 : 0);
		let across = (x - middle) / half;
		if (Math.abs(across) >= 1) continue;
		let pores = grain(x >> 1, y >> 2, 21) > 0.93 ? 0.2 : 0;
		let seam = Math.abs(across - 0.38) < 0.06 ? 0.16 : 0;
		return round(across, 1.05) - pores - seam - (isCrack(x, y, 31) ? 0.45 : 0) - (y > 88 ? 0.2 : 0);
	}
	return null;
};

/** The ribs of something that died before there was a dungeon, across the whole wall. */
export const ribs: Enormous = {
	draw: () => carve(8, ribsAt, true),
	palette: materialOf(["#33283a", "#5c4a50", "#8a7466", "#b39c7c", "#d8c49a", "#f0e4c0"]),
};
