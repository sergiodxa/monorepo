/**
 * Somebody long and calm asleep under the ice. One of the enormous things of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Enormous } from "../shading";

import { Sketch, TILE } from "../../sketch";

/** The points of whoever sleeps under the ice, from the head to the tail, with half as wide as the body is there. */
const BODY = [
	[26, 66, 13],
	[62, 60, 27],
	[112, 64, 34],
	[168, 78, 33],
	[224, 92, 25],
	[276, 92, 16],
	[322, 74, 9],
	[352, 54, 4],
] as const;

/** How far inside the body a point is, from 1 at its middle to 0 at its edge, below 0 outside. */
function depthIn(x: number, y: number): number {
	let most = -1;
	for (let at = 0; at < BODY.length - 1; at++) {
		let [fromX, fromY, from] = BODY[at]!;
		let [toX, toY, to] = BODY[at + 1]!;
		let [dx, dy] = [toX - fromX, toY - fromY];
		let share = Math.min(
			1,
			Math.max(0, ((x - fromX) * dx + (y - fromY) * dy) / (dx * dx + dy * dy)),
		);
		let far = Math.hypot(x - fromX - dx * share, y - fromY - dy * share);
		most = Math.max(most, 1 - far / (from + (to - from) * share));
	}
	return most;
}

/** The fins of the sleeper: where each begins, where it ends, and how wide it is where it begins. */
const FINS = [
	{ x: 116, y: 88, toX: 168, toY: 146, wide: 17 },
	{ x: 104, y: 40, toX: 150, toY: 8, wide: 13 },
	{ x: 344, y: 60, toX: 380, toY: 26, wide: 12 },
	{ x: 344, y: 58, toX: 382, toY: 84, wide: 11 },
] as const;

/** Whether a point is in one of the fins. */
function isFin(x: number, y: number): boolean {
	return FINS.some(({ toX, toY, wide, x: fromX, y: fromY }) => {
		let [dx, dy] = [toX - fromX, toY - fromY];
		let share = ((x - fromX) * dx + (y - fromY) * dy) / (dx * dx + dy * dy);
		if (share < 0 || share > 1) return false;
		let bend = Math.sin(share * Math.PI) * 7;
		let far = Math.abs(((x - fromX) * dy - (y - fromY) * dx) / Math.hypot(dx, dy) + bend);
		return far < wide * Math.sin(Math.PI * (0.3 + share * 0.7));
	});
}

/** Somebody long and calm asleep under the ice, with an eye shut, as a shadow with no hard edge. */
function drawSleeper(): Sketch {
	return new Sketch(TILE * 5, TILE * 12).each((x, y) => {
		let depth = depthIn(x, y);
		let [across, down] = [x - 52, y - 58];
		let isLid = Math.abs(down - (6 - across * across * 0.05)) < 1.3 && Math.abs(across) < 9;
		if (isLid) return "w";
		if (depth > 0.2) return (x + y * 2) % 41 < 3 && depth < 0.6 ? "u" : "v";
		if (depth > 0) return "u";
		if (isFin(x, y)) return "u";
		return depth > -0.14 && (x + y) % 2 === 0 ? "u" : null;
	});
}

/** Somebody long and calm asleep under the ice. */
export const sleeper: Enormous = {
	draw: drawSleeper,
	palette: { u: "#12305c70", v: "#0c244cb0", w: "#d8f4ffd0" },
};
