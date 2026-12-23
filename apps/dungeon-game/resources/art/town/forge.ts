/**
 * The mouth of a forge as a hollow in a wall: an arch of thick stones, its inner faces and its floor
 * going back to a dark wall, and the coals heaped inside, whose light fades toward the edges. The
 * smith's workshop and its front on the street draw the same one in their own size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Sketch } from "../sketch";

import { band, grain } from "../sketch";

/** The size of a mouth, in pixels of the drawing. */
export interface ForgeMouth {
	/** The middle of the arch, between two pixels. */
	middle: number;
	/** Where the arch starts to bend. */
	spring: number;
	/** Where its floor ends in front. */
	foot: number;
	/** Half of how wide it opens. */
	radius: number;
	/** How thick the stones around it are. */
	ring: number;
	/** How much of its floor is seen. */
	depth: number;
}

/** Stone in the light of the fire, from the closest to the furthest. */
const GLOW = ["E", "F", "G", "H", "9", "0"] as const;

/** A key of the stone in the light of the fire. */
function glow(distance: number): string {
	return GLOW[Math.max(0, Math.min(GLOW.length - 1, Math.floor(distance)))]!;
}

/** The stones around the mouth. */
function ringAt({ middle, radius, ring, spring }: ForgeMouth, x: number, y: number): string | null {
	let across = x - middle;
	let far = Math.hypot(across, Math.min(0, y - spring));
	if (far > radius + ring) return null;
	if (far > radius + ring - 1) return "0";
	let along = y < spring ? (Math.atan2(spring - y, across) / Math.PI) * 9 : (y - spring) / 9;
	if (along - Math.floor(along) < 0.12) return "Y";
	if (far < radius + 1.5) return "Y";
	if (far > radius + ring - 2.5) return "R";
	return across < 0 ? "U" : "V";
}

/** What is seen through the mouth: its floor, its back and its sides. */
function hollowAt(mouth: ForgeMouth, x: number, y: number): string {
	let { depth, foot, middle, radius, spring } = mouth;
	let across = x - middle;
	let far = Math.hypot(across, Math.min(0, y - spring));
	if (far > radius - 1) return "0";
	let back = foot - depth;
	let reach = radius * 0.68;
	let distance =
		Math.hypot(across, (y - back) * 0.85) / (radius * 0.31) + grain(x >> 1, y >> 1, 231) * 0.5;
	if (y > back) {
		let half = reach + ((y - back) / depth) * (radius - reach);
		if (Math.abs(across) <= half) {
			let lane = Math.floor((across / half) * 3 + 3);
			let isJoint = Math.floor(((across - 1) / half) * 3 + 3) !== lane || y === back + (depth >> 1);
			return glow(distance * 0.8 + (isJoint ? 1 : 0));
		}
	}
	let deep = Math.hypot(across, Math.min(0, y - spring - radius * 0.12));
	if (deep <= reach && y <= back) {
		if (deep > reach - 1 || y === back) return "0";
		let row = Math.floor((back - y) / 6);
		let isJoint = (back - y) % 6 === 5 || (((x + row * 6) % 12) + 12) % 12 === 0;
		return glow(distance + 0.9 + (isJoint ? 1 : 0));
	}
	let turn = y < spring ? (Math.atan2(spring - y, across) / Math.PI) * 9 : (y - spring) / 9;
	return glow(distance * 0.8 + (turn - Math.floor(turn) < 0.14 ? 1.4 : 0));
}

/** The heap of coals and the flames over it, or null around them. */
function fireAt({ depth, foot, middle, radius }: ForgeMouth, x: number, y: number): string | null {
	let across = (x - middle) / (radius * 0.74);
	let base = foot - depth * 0.3;
	let heap = base - Math.sqrt(Math.max(0, 1 - across ** 2)) * depth * 0.72;
	if (Math.abs(across) < 0.92 && y >= heap && y <= base + (1 - across ** 2) * 2) {
		let coal = grain(x >> 1, y >> 1, 232);
		let heat = Math.abs(across) * 0.7 + (y - heap) / depth;
		return band(
			coal * 0.55 + heat,
			[
				[0.3, "u"],
				[0.55, "x"],
				[0.85, "y"],
				[1.05, "4"],
			],
			"9",
		);
	}
	let tongues = [
		[-0.5, 0.42],
		[-0.12, 0.8],
		[0.22, 0.62],
		[0.56, 0.36],
	] as const;
	for (let [at, tall] of tongues) {
		let top = heap - tall * radius * 0.72;
		let share = (y - top) / (heap - top);
		if (share < 0 || share > 1) continue;
		let wide = 0.17 * Math.sin(Math.min(1, share * 1.15) * Math.PI * 0.62);
		let off = Math.abs(across - at - Math.sin(share * 4 + at * 9) * 0.05);
		if (off > wide) continue;
		return band(
			off / wide + (1 - share) * 0.6,
			[
				[0.45, "u"],
				[0.9, "x"],
			],
			"y",
		);
	}
	return null;
}

/** Opens a mouth in a drawing of a wall. */
export function carveForge(sketch: Sketch, mouth: ForgeMouth): Sketch {
	let { foot, middle, radius, spring } = mouth;
	return sketch.each((x, y) => {
		if (y > foot) return null;
		let far = Math.hypot(x - middle, Math.min(0, y - spring));
		if (far > radius) return ringAt(mouth, x, y);
		return (far < radius - 1 ? fireAt(mouth, x, y) : null) ?? hollowAt(mouth, x, y);
	});
}
