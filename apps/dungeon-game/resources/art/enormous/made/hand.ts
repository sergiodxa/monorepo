/**
 * The hand of a statue nobody could stand up. One of the enormous things of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Enormous, Relief } from "../shading";

import { grain } from "../../sketch";
import { carve, isCrack, materialOf, round } from "../shading";

import { MARBLE } from "./marble";
import { nail } from "./nail";

/** The fingers of the hand, that hold on to the top of the wall: the middle of each, half its width and its tip. */
const FINGERS = [
	{ x: 40, half: 23, tip: 66 },
	{ x: 95, half: 27, tip: 86 },
	{ x: 153, half: 28, tip: 91 },
	{ x: 210, half: 27, tip: 60, isBroken: true },
	{ x: 261, half: 21, tip: 70 },
] as const;

/** The light of the hand. */
const handAt: Relief = (x, y) => {
	for (let finger of FINGERS) {
		let joint = Math.cos(((finger.tip - y) / finger.half / 1.75 - 1) * Math.PI) * 1.6;
		let across = (x - finger.x) / (finger.half + joint);
		if (Math.abs(across) >= 1) continue;
		let isBroken = "isBroken" in finger;
		let ragged = isBroken ? (grain(x >> 2, 3, 61) - 0.5) * 9 + across * 5 : 0;
		let end = finger.tip + ragged;
		let curve = isBroken ? 0 : finger.half * (1 - Math.sqrt(1 - across * across)) * 0.95;
		if (y >= end - curve) return null;
		if (isBroken && y > end - 7) return 0.46 + (grain(x >> 1, y >> 1, 62) - 0.5) * 0.3;
		let up = (end - y) / finger.half;
		let plate = isBroken ? null : nail(across, up);
		if (plate !== null) return plate;
		let knuckle = Math.abs(y - (finger.tip - finger.half * 1.75) - across * across * 5);
		let crease = !isBroken && (knuckle < 1 || Math.abs(knuckle - 5) < 0.8) ? 0.3 : 0;
		let tip = up < 0.3 ? 0.12 : 0;
		return round(across, 0.95) - crease - tip - (isCrack(x, y, 17, 53) ? 0.4 : 0);
	}
	return null;
};

/** The hand of a statue nobody could stand up. */
export const hand: Enormous = { draw: () => carve(9, handAt), palette: materialOf(MARBLE) };
