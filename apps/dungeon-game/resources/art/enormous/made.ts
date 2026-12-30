/**
 * The enormous things somebody made: the hand and the foot of a fallen statue in the ruins, and the gear and the chain
 * of the forge. The hand and the foot are marble with cracks, and the metal has rust.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain, TILE } from "../sketch";

import type { Relief } from "./shading";

import { carve, isCrack, materialOf, round } from "./shading";

/** A whole turn. */
const TURN = Math.PI * 2;

/** The fingers of the hand, that hold on to the top of the wall: the middle of each, half its width and its tip. */
const FINGERS = [
	{ x: 40, half: 23, tip: 66 },
	{ x: 95, half: 27, tip: 86 },
	{ x: 153, half: 28, tip: 91 },
	{ x: 210, half: 27, tip: 60, isBroken: true },
	{ x: 261, half: 21, tip: 70 },
] as const;

/** The light of a nail at the tip of a finger or a toe, or null outside of it. */
function nail(across: number, up: number): number | null {
	let shape = Math.max(Math.abs(across) / 0.56, Math.hypot(across / 0.8, (up - 0.48) / 0.42));
	if (shape >= 1) return null;
	if (shape > 0.88) return 0.44;
	return up < 0.24 ? 0.98 : 0.8 - (across + 0.2) ** 2 * 0.3;
}

/** The light of the hand. */
const hand: Relief = (x, y) => {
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

/** The toes of the foot, by the middle of each on the floor, half its width and how high it is. */
const TOES = [
	{ x: 58, half: 40, high: 60 },
	{ x: 120, half: 24, high: 50 },
	{ x: 165, half: 22, high: 44 },
	{ x: 206, half: 20, high: 38 },
	{ x: 243, half: 18, high: 32 },
] as const;

/** The strap of the sandal over the toes, by its middle and half its width. */
const STRAP = { from: 24, falls: 0.075, half: 8 } as const;

/** The light of the foot. */
const foot: Relief = (x, y) => {
	let floor = TILE * 3;
	if (y >= floor - 7) {
		if (x < 8 || x > 272) return null;
		return y === floor - 7 ? 0.7 : 0.36 - (y > floor - 3 ? 0.16 : 0);
	}
	for (let { half, high, x: middle } of TOES) {
		let across = (x - middle) / half;
		let up = (floor - 7 - y) / high;
		if (Math.abs(across) >= 1 || up > Math.sqrt(1 - across * across * 0.72)) continue;
		let plate = nail(across * 1.25, up * 0.95 - 0.02);
		if (plate !== null) return plate;
		return (
			round(across, 0.8) -
			(up < 0.1 ? 0.2 : 0) +
			(up > 0.75 ? 0.06 : 0) -
			(isCrack(x, y, 9, 71) ? 0.4 : 0)
		);
	}
	let side = (x - 140) / 132;
	if (Math.abs(side) >= 1) return null;
	let top = 6 + Math.max(0, x - 60) * 0.1 + 74 * Math.abs(side) ** 7;
	if (y < top) return null;
	let strap = (y - STRAP.from - x * STRAP.falls) / STRAP.half;
	if (Math.abs(strap) < 1) return Math.abs(strap) > 0.72 ? 0.12 : 0.5 - strap * 0.2;
	return 0.66 - side * side * 0.35 - (y > 46 ? 0.2 : 0) - (isCrack(x, y, 12, 67) ? 0.3 : 0);
};

/** The gear, whose middle is far over the wall: its teeth, its rim and its spokes, by how far from there they are. */
const GEAR = { x: 160, y: -62, teeth: 40, tip: 152, rim: 134, inner: 104, spokes: 14 } as const;

/** Whether a turn of the gear is at one of its spokes, and how far across it, from -1 to 1. */
function spokeAt(angle: number, far: number): number | null {
	let step = TURN / GEAR.spokes;
	let off = (angle / step - Math.round(angle / step)) * step * far;
	return Math.abs(off) < 11 ? off / 11 : null;
}

/** The light of the gear. */
const gear: Relief = (x, y) => {
	let [across, down] = [x - GEAR.x, y - GEAR.y];
	let far = Math.hypot(across, down);
	let angle = Math.atan2(across, down);
	let rust = grain(x >> 2, y >> 2, 91) > 0.86 ? 0.12 : 0;
	if (far >= GEAR.rim) {
		let tooth = (angle / TURN) * GEAR.teeth;
		let within = Math.abs(tooth - Math.round(tooth)) * 2;
		let narrow = 0.62 - ((far - GEAR.rim) / (GEAR.tip - GEAR.rim)) * 0.14;
		if (far >= GEAR.tip || within > narrow) return null;
		return (far > GEAR.tip - 4 ? 0.34 : 0.7) - within * 0.25 - rust;
	}
	if (far >= GEAR.inner) {
		let ring = (far - GEAR.inner) / (GEAR.rim - GEAR.inner);
		let bolt = (angle / TURN) * GEAR.teeth * 0.5 + 0.25;
		let off = Math.hypot((bolt - Math.round(bolt)) * 38, (ring - 0.5) * 30);
		if (off < 5) return off > 3.6 ? 0.1 : 0.95;
		if (ring < 0.12 || ring > 0.9) return 0.86 - rust;
		return ring < 0.2 || ring > 0.82 ? 0.2 : 0.54 - rust;
	}
	let spoke = spokeAt(angle, far);
	return spoke === null ? null : round(spoke, 0.9) - 0.1 - rust;
};

/** The chain: how far apart two links that look the same are, and the measures of one of each. */
const CHAIN = { every: 128, middle: 54, long: 47, high: 32, hole: 15, thin: 30, bar: 10 } as const;

/** How far a point is from the outside of a link seen from the front, and from its hole, as a long ring. */
function ringAt(off: number, down: number): number {
	let straight = CHAIN.long - CHAIN.high;
	return Math.hypot(Math.max(0, Math.abs(off) - straight), down);
}

/** The light of the chain, stretched from one wall to the other: a link from the front, and the next from its edge. */
const chain: Relief = (x, y) => {
	let link = Math.round(x / CHAIN.every) * CHAIN.every;
	let off = x - link;
	let down = y - CHAIN.middle;
	let rust = grain(x >> 2, y >> 2, 71) > 0.84 ? 0.14 : 0;
	let edge = CHAIN.every / 2 - Math.abs(off);
	let isOver = edge < CHAIN.thin && Math.abs(down) < CHAIN.bar;
	if (isOver) return round(down / CHAIN.bar, 0.95) - rust;
	let far = ringAt(off, down);
	if (far >= CHAIN.high || far <= CHAIN.hole) return null;
	let across = ((far - CHAIN.hole) / (CHAIN.high - CHAIN.hole)) * 2 - 1;
	return round(down < 0 ? -across : across, 0.9) - rust - (down > 0 ? 0.16 : 0);
};

/** The colors of marble, of the gear and of the chain. */
const COLORS = {
	marble: ["#33384a", "#5b6472", "#848c90", "#acb0aa", "#d2d2c2", "#f2eee0"],
	bronze: ["#26182a", "#4a2e30", "#744a34", "#a0703e", "#c99a54", "#ecc880"],
	iron: ["#1f1c2a", "#3a384a", "#5a5a6c", "#808294", "#a9adba", "#d4d9e0"],
} as const;

/** What was made, ready to cut in tiles. */
export const MADE = {
	hand: { draw: () => carve(9, hand), palette: materialOf(COLORS.marble) },
	foot: { draw: () => carve(9, foot), palette: materialOf(COLORS.marble) },
	gear: { draw: () => carve(10, gear), palette: materialOf(COLORS.bronze) },
	chain: { draw: () => carve(8, chain, true), palette: materialOf(COLORS.iron) },
} as const;
