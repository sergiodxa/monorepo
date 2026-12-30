/**
 * The enormous things that are inside of something else: whoever sleeps under the ice and the tusk in it, and what the
 * walls of the Abyss are shaped like, drawn only with light and shadow so it is made of the very stone it is on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain, Sketch, TILE } from "../sketch";

import { materialOf, round, toneAt } from "./shading";

/** The size of a drawing on the far wall, in pixels. */
const WALL = { width: TILE * 10, height: TILE * 3 } as const;

/** How much of a relief shows at a height of the wall, which its top hides in the dark. */
function shown(y: number): number {
	return Math.min(1, Math.max(0, (y - 14) / 22));
}

/** The key of a groove or a ridge in the stone, by how deep it is: below 0 is in shadow and over 0 in the light. */
function pressed(depth: number, x: number, y: number): string | null {
	let felt = depth * shown(y) + (grain(x >> 1, y >> 1, 41) - 0.5) * 0.16;
	if (felt < -0.62) return "D";
	if (felt < -0.24) return "d";
	if (felt > 0.62) return "L";
	return felt > 0.26 ? "l" : null;
}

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

/** The keys that leave a wall its own color and only light it or darken it. */
const RELIEF = { D: "#0a0614d4", d: "#0a06148c", l: "#fff2e838", L: "#fff2e866" } as const;

/** The middle of the tusk at a share of its way from its root to its tip, and half as thick as it is there. */
function tuskAt(share: number): { x: number; y: number; half: number } {
	return {
		x: share * 288,
		y: 26 + Math.sin(share * Math.PI * 0.86) * 44 - share * 12,
		half: 19 * (1 - share) ** 0.62 + 1,
	};
}

/** The light of the tusk at a point, or null outside of it. */
function tusk(x: number, y: number): number | null {
	let share = Math.min(1, Math.max(0, x / 288));
	let { half, x: middle, y: height } = tuskAt(share);
	if (Math.abs(x - middle) > 1) return null;
	let across = (y - height) / half;
	if (Math.abs(across) >= 1) return null;
	let ring = Math.abs(((share * 30 + across * across * 0.7) % 3) - 1.5) < 0.12 ? 0.13 : 0;
	return round(across, 0.95) - ring - share * 0.06;
}

/** A tusk inside a wall of clear ice, with the edge of the ice broken around it. */
function drawTusk(): Sketch {
	return new Sketch(WALL.height, WALL.width).each((x, y) => {
		let ragged = (at: number, salt: number) => Math.abs(((at + salt) % 38) - 19) * 0.55;
		let inside = Math.min(
			x - 3 - ragged(y, 7),
			WALL.width - 4 - x - ragged(y, 25),
			WALL.height - 4 - y - ragged(x, 3) * 0.5,
		);
		if (inside < 0) return null;
		let dark = y < 22 && grain(x >> 1, y >> 1, 5) > (y - 6) / 16;
		if (dark) return null;
		if (inside < 2) return "0";
		if (inside < 5) return "k";
		let glint = (x + y * 1.4) % 97;
		let light = tusk(x, y);
		if (light !== null) return glint < 5 ? "f" : toneAt(light, x, y);
		if (tusk(x, y - 4) !== null || tusk(x, y + 2) !== null) return "n";
		if (glint < 4 || (glint > 8 && glint < 10)) return "k";
		return grain(x >> 3, y >> 2, 15) > 0.8 ? "j" : "i";
	});
}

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

/** The colors of what is in the ice, and the ice itself. */
const FROST = {
	tusk: ["#2c4668", "#4d7196", "#7a9fba", "#a8c6d2", "#d2e4e2", "#f4f8f0"],
	ice: { i: "#27507eee", j: "#2f5d8cee", k: "#a6def2", n: "#1b3a62f2" },
	under: { u: "#12305c70", v: "#0c244cb0", w: "#d8f4ffd0" },
} as const;

/** What is hidden, ready to cut in tiles. */
export const HIDDEN = {
	sleeper: { draw: drawSleeper, palette: FROST.under },
	tusk: { draw: drawTusk, palette: materialOf(FROST.tusk, FROST.ice) },
	print: { draw: drawPrint, palette: RELIEF },
	eyelid: { draw: drawEyelid, palette: RELIEF },
} as const;
