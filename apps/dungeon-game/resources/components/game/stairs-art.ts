/**
 * The stairs of the dungeon and the home, seen from above and from the front like the rest of the
 * room: both climb or sink away from the player, lighter the higher a step is, so the way they go
 * reads from the light alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Drawing } from "./item-art";

import { band, grain, Sketch } from "./sketch";

/** The keys of each step going up, from the highest: its edge, its top and its worn spots, then its face. */
const CLIMB = ["TtiqQ", "tuvrR", "uvwyY", "vwxzZ", "wxkjJ"] as const;

/** Draws the low wall on a side of the steps, cut in blocks and lit from the left. */
function drawRail(sketch: Sketch, left: number, height: number): void {
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < 8; x++) {
			let isJoint = y % 12 === 11;
			let worn = grain(x + left, y, 2) < 0.08 ? "l" : "M";
			let key = band(
				x,
				[
					[2, "L"],
					[6, worn],
				],
				"l",
			);
			if (isJoint) key = "d";
			else if (y % 12 === 0) key = "L";
			sketch.fill(left + x, y + 1, 1, 1, key);
		}
	}
}

/** Steps between two low walls that rise from the floor into warm light. */
function drawClimb(): Sketch {
	let sketch = new Sketch(78, 72);
	sketch.each((x, y) => {
		let reach = Math.max(2, 8 - Math.floor(y / 11));
		return (y > 6 && y < 73 && x > 63 && x < 64 + reach) || (y > 71 && y < 75 && x > 5 && x < 67)
			? "s"
			: null;
	});
	sketch.fill(0, 0, 64, 72, "o").fill(10, 1, 44, 4, "T");
	CLIMB.forEach((keys, step) => {
		let [edge, top, spot, face, dark] = Array.from(keys) as [
			string,
			string,
			string,
			string,
			string,
		];
		let y = 4 + step * 13;
		let joint = step % 2 === 0 ? 14 : 7;
		sketch.fill(10, y, 44, 5, top).fill(10, y, 44, 1, spot);
		sketch
			.fill(10, y + 5, 44, 1, edge)
			.fill(10, y + 6, 44, 1, spot)
			.fill(10, y + 7, 44, 1, "o");
		sketch.fill(10, y + 8, 44, 5, face).fill(10, y + 8, 44, 1, dark);
		for (let x = joint; x < 44; x += 15) sketch.fill(10 + x, y + 8, 1, 5, dark);
		sketch.each((column, row) => {
			if (column < 10 || column > 53) return null;
			let chance = grain(column, row, step);
			if (row > y && row < y + 5 && chance < 0.05) return spot;
			return row > y + 8 && row < y + 13 && chance < 0.05 ? dark : null;
		});
	});
	for (let left of [1, 55]) {
		drawRail(sketch, left, 60);
		sketch
			.fill(left, 61, 8, 1, "o")
			.fill(left, 62, 8, 9, "m")
			.fill(left, 62, 2, 9, "d")
			.fill(left, 66, 8, 1, "J");
	}
	return sketch.fill(9, 1, 1, 70, "o").fill(54, 1, 1, 70, "o").fill(1, 71, 62, 1, "o");
}

/** The keys of each step going down, from the deepest: its edge, its top and its worn spots. */
const SINK = ["bba", "eeb", "gfe", "hgf", "jih"] as const;

/** An opening in the floor whose steps sink from its near edge into the dark. */
function drawSink(): Sketch {
	let sketch = new Sketch(64, 64).fill(0, 0, 64, 64, "o").fill(8, 8, 48, 56, "k");
	sketch.each((x, y) => {
		if (x < 8 || x > 55 || y < 8 || y > 21) return null;
		let course = Math.floor((y - 8) / 6);
		let isJoint = (y - 8) % 6 === 5 || (x + course * 8) % 16 === 15;
		return isJoint ? "k" : (["g", "e", "a"][course] ?? "k");
	});
	SINK.forEach(([edge, top, spot], step) => {
		let y = 24 + step * 8;
		sketch.fill(8, y, 48, 8, top!).fill(8, y, 48, 2, step === 0 ? "k" : "a");
		sketch.fill(8, y + 6, 48, 1, edge!).fill(8, y + 7, 48, 1, "k");
		sketch.each((x, row) => {
			let isTop = x > 7 && x < 56 && row > y + 1 && row < y + 6;
			return isTop && grain(x, row, step + 5) < 0.06 ? spot! : null;
		});
	});
	sketch.fill(8, 62, 48, 1, "l").fill(8, 63, 48, 1, "d");
	sketch.fill(8, 10, 3, 52, "k");
	for (let left of [1, 57]) {
		for (let y = 1; y < 63; y++) {
			let row = ["L", "M", "M", "M", "l", "d"].map((key) =>
				band(
					y % 14,
					[
						[1, "L"],
						[13, key],
					],
					"d",
				),
			);
			row.forEach((key, x) => sketch.fill(left + x, y, 1, 1, key));
		}
	}
	for (let x = 1; x < 63; x++) {
		let isJoint = x % 16 === 15;
		["L", "M", "M", "l", "d"].forEach((key, y) => sketch.fill(x, y + 1, 1, 1, isJoint ? "d" : key));
	}
	return sketch.fill(7, 6, 50, 2, "o").fill(7, 6, 1, 58, "o").fill(56, 6, 1, 58, "o");
}

/** Stone that every stair shares: its outline, and the light and the shade of its border. */
const STONE = { o: "#1a1624", L: "#dedaf2", M: "#a9a4c6", l: "#7d78a0", d: "#5b5680" };

/** The stairs to the floor above. */
export const STAIRS_UP: Drawing = {
	grid: drawClimb().grid(),
	palette: {
		...STONE,
		T: "#fff3c4",
		t: "#efdcb0",
		i: "#dcc49c",
		q: "#a27f82",
		Q: "#6b5068",
		u: "#c4b4b2",
		v: "#a29bb6",
		w: "#837ea1",
		x: "#6b6790",
		k: "#5a5579",
		r: "#756580",
		R: "#4b415f",
		y: "#5d5778",
		Y: "#3c3756",
		z: "#4f4a6d",
		Z: "#322e4b",
		j: "#454062",
		J: "#2b2742",
		m: "#4a4566",
		s: "#0a08187a",
	},
};

/** The stairs to the floor below. */
export const STAIRS_DOWN: Drawing = {
	grid: drawSink().grid(),
	palette: {
		...STONE,
		k: "#07050d",
		a: "#14101f",
		b: "#1f1a2f",
		e: "#2a253c",
		f: "#373250",
		g: "#443f60",
		h: "#4d4869",
		i: "#5d587c",
		j: "#7d78a0",
	},
};

/**
 * The home's door to the street, open in the wall closest to the player: a mat before it, and the
 * light of the day over its threshold.
 */
export const HOME_EXIT: Drawing = {
	grid: new Sketch(52, 88)
		.each((x, y) => {
			let side = Math.min(x, 87 - x);
			if (y < 18) {
				if (side < 14) return null;
				if (side === 14 || y === 0 || y === 17) return "o";
				if (side < 17 || y < 3 || y > 14) return "y";
				return (x + y) % 4 === 0 ? "r" : "R";
			}
			if (side < 8)
				return band(
					side,
					[
						[1, "o"],
						[3, "h"],
						[6, "k"],
						[7, "D"],
					],
					"o",
				);
			let glow = (y - 18) / 34 - side * 0.004 + (grain(x >> 1, y >> 1, 9) - 0.5) * 0.16;
			if (y === 26 || y === 34) return glow > 0.5 ? "w" : "K";
			return band(
				glow,
				[
					[0.18, "K"],
					[0.42, "k"],
					[0.68, "h"],
					[0.9, "w"],
				],
				"W",
			);
		})
		.grid(),
	palette: {
		o: "#28222c",
		h: "#d69a5c",
		k: "#b07840",
		K: "#8a5a34",
		D: "#64402a",
		w: "#f4cf8c",
		W: "#fff2c4",
		y: "#e0b048",
		r: "#4f7cc0",
		R: "#3d609f",
	},
};
