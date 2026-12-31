/**
 * The Swamp: the walls of the drowned city with mud halfway up and creepers hanging from their top, a floor of brown mud
 * with skins of algae, boards to walk on, and pods full of fireflies for light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../../sprite";
import type { DoorLook } from "../../strata/doors";
import type { Skin } from "../../strata/walls";
import type { TileSet } from "../../tiles";
import type { StyleLook } from "../look";

import { band, grain, Sketch, TILE } from "../../sketch";
import { flip } from "../../sprite";
import {
	drawPatch,
	drawScatter,
	drift,
	edgesOf,
	nameMarks,
	nameSlabs,
	SHADES,
	SHADOWS,
	swell,
} from "../../strata/texture";
import { drawWalls, halves } from "../../strata/walls";
import { CRACKS } from "../../tiles/marks";
import { familyOf, join } from "../../tileset";

/** The creepers that hang from the top of a wall: the column of each, how far down it comes and how wide it is. */
const CREEPERS = [
	[3, 26, 2.4],
	[9, 15, 2.2],
	[15, 34, 2.8],
	[22, 19, 2.2],
	[28, 29, 2.6],
] as const;

/** The key of a creeper at a pixel of the wall, or null where the stone shows: a string of leaves, each lit on its left. */
function creeperAt(x: number, y: number, salt: number): string | null {
	for (let [middle, long, wide] of CREEPERS) {
		let isEdge = middle < 5 || middle > 26;
		let end = long + (isEdge ? 0 : Math.round((grain(middle, salt, 201) - 0.5) * 14));
		let leaf = (y - 6) % 6;
		let half = y > end - 3 ? 1.2 : wide * (leaf < 1 ? 0.5 : 1.25 - leaf * 0.13);
		let off = x - middle - Math.sin(y * 0.24 + middle) * 0.8;
		if (y > end + 1 || Math.abs(off) > half + 1) continue;
		if (y > end || Math.abs(off) > half) return "0";
		return band(
			off / half,
			[
				[-0.2, "L"],
				[0.5, "M"],
			],
			"N",
		);
	}
	return null;
}

/** The height of the mud against a wall at a column, which is the same at both ends of a tile. */
function mudAt(x: number): number {
	return (
		43 +
		Math.round(Math.sin((x / TILE) * Math.PI * 2) * 2.4 + Math.sin((x / TILE) * Math.PI * 4) * 1.2)
	);
}

/** The far wall: large blocks, a mossy edge with creepers, and mud that has dried in steps. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y < 2 || y === 63) return "0";
		let edge = 7 + Math.round(Math.abs(Math.sin((x / 8) * Math.PI)) * 2.4);
		if (y < edge) return y < 4 ? "L" : band(y, [[edge - 1.5, "M"]], "N");
		if (y === edge) return "0";
		let creeper = creeperAt(x, y, salt);
		if (creeper !== null) return creeper;
		let mud = mudAt(x);
		if (y >= mud) {
			if (y === mud) return "0";
			if (y < mud + 3) return "f";
			return y > 57 ? "c" : band(grain(x >> 2, y >> 1, 202), [[0.16, "c"]], "a");
		}
		let row = Math.floor((y - 8) / 12);
		let along = (x + (row % 2) * 8) % 16;
		let down = (y - 8) % 12;
		if (along === 15 || down === 11) return "0";
		if (along === 0 || down === 0) return "T";
		if (along > 12 || down > 8) return "V";
		return "U";
	});
}

/** A trunk that grew against the wall, with its roots in the mud. */
function drawPost(): Sketch {
	return drawFace().each((x, y) => {
		if (y < 3 || y > 62) return null;
		let foot = Math.max(0, y - 46) * 0.42 + Math.max(0, 12 - y) * 0.3;
		let half = 5.4 + foot;
		let off = x - 15.5 - Math.sin(y * 0.13) * 1.6;
		if (Math.abs(off) > half + 1) return null;
		if (Math.abs(off) > half) return "0";
		if (Math.abs(off - 1.6 - Math.sin(y * 0.3) * 0.6) < 0.8 && y % 19 > 5) return "J";
		return band(
			off / half,
			[
				[-0.35, "G"],
				[0.4, "H"],
			],
			"I",
		);
	});
}

/** A window of the old city, choked with mud, where two eyes of a frog can be made out. */
function drawNiche(): Sketch {
	return drawFace()
		.each((x, y) => {
			let top = 18 + Math.max(0, Math.abs(x - 15.5) - 5) ** 1.5 * 0.6;
			if (x < 4 || x > 27 || y < top || y > 45) return null;
			if (x < 6 || x > 25 || y < top + 2) return x < 6 ? "T" : "V";
			if (x === 6 || x === 25 || y < top + 3) return "0";
			return y > 39 ? "c" : "Z";
		})
		.fill(12, 35, 2, 2, "2")
		.fill(18, 35, 2, 2, "2");
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		if (distance < 6) return distance === 5 ? "0" : band(distance, [[2, "a"]], "f");
		let row = along % 16;
		if (row === 15) return "0";
		if (row === 0) return "G";
		return distance > 12 ? "I" : "H";
	},
	trim: (distance, along) => {
		if (distance < 0) return "0";
		let long = 7 + Math.round(Math.abs(Math.sin((along / 8) * Math.PI)) * 2.4);
		if (distance > long) return null;
		if (distance === 0 || distance === long) return "0";
		return band(
			distance,
			[
				[3, "L"],
				[6, "M"],
			],
			"N",
		);
	},
	dimmed: { G: "H", H: "I", I: "J", L: "M", M: "N", a: "c", f: "a" },
	jamb: (across, y) => {
		if (across > 8) return null;
		if (across === 0 || across === 8 || y < 2) return "0";
		if (y > 50) return "a";
		return band(
			across,
			[
				[3, "T"],
				[6, "U"],
			],
			"V",
		);
	},
	beyond: "X",
};

/** The floor: mud with a wet shine in long drops, and a skin of algae over some of it. */
function drawMud(sides: string, tone: 0 | 1, salt: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			let wet = drift(x, y, salt);
			let isInside = Math.min(lit, shaded) > 3;
			if (tone === 1 && isInside && wet > 0.68) return "e";
			if (tone === 1 && isInside && wet > 0.63) return "k";
			let line = (y + Math.round(Math.sin((x / TILE) * Math.PI * 2) * 1.6)) % 16;
			if (line === 4 && (x + salt * 5) % 32 < 11) return "f";
			if (line === 5 && (x + salt * 5) % 32 < 13) return "d";
			return band(
				wet,
				[
					[0.36, "c"],
					[0.55, "a"],
				],
				"b",
			);
		})
		.tile();
}

/** The way through a door: boards laid over the mud, tied with creepers. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let [across, along] = isTurned ? [x, y] : [y, x];
			let board = across % 8;
			if (board === 0) return "0";
			if (along === 6 || along === 25) return "M";
			return band(
				board,
				[
					[2, "G"],
					[6, "H"],
				],
				"I",
			);
		})
		.tile();
}

/** A pod with fireflies inside, which hangs from a stalk. */
function drawPods(places: ReadonlyArray<readonly [x: number, y: number, half: number]>): Grid {
	let sketch = new Sketch();
	for (let [cx, cy, half] of places)
		sketch.fill(cx, 0, 1, cy - half, "M").each((x, y) => {
			let far = Math.hypot((x - cx) / half, (y - cy) / (half * 1.3));
			if (far > 1.26) return null;
			if (far > 1) return "0";
			if (y < cy - half * 0.8) return "M";
			return band(
				far,
				[
					[0.45, "1"],
					[0.82, "2"],
				],
				"3",
			);
		});
	return sketch.tile();
}

/** A tree of the swamp, which stands on its roots, as a pillar. */
function drawPillar(): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y < 2 || y > 61) return null;
		let off = x - 15.5 - Math.sin(y * 0.12) * 1.2;
		let half = 6 + Math.max(0, y - 40) * 0.36 + Math.max(0, 14 - y) * 0.5;
		if (Math.abs(off) > half + 1) return null;
		let isGap = y > 50 && Math.abs(Math.abs(off) - half * 0.45) < (y - 50) * 0.22;
		if (Math.abs(off) > half || isGap || y === 61) return "0";
		if (y < 13)
			return band(
				off / half,
				[
					[-0.2, "L"],
					[0.5, "M"],
				],
				"N",
			);
		if (y === 13) return "0";
		if (Math.hypot(off - 1.5, (y - 30) * 0.7) < 2.2) return "J";
		return band(
			off / half,
			[
				[-0.35, "G"],
				[0.4, "H"],
			],
			"I",
		);
	});
}

/** The dark past the walls, with trunks barely in sight. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return "X";
			let trunk = Math.abs(((x + index * 9 + Math.sin(y * 0.2) * 1.4) % 21) - 6);
			if (trunk < 1.5) return "Y";
			return swell(x, y, index + 210) > 0.66 ? "Y" : "X";
		})
		.tile();
}

const REED: Grid = ["..H..", "..H..", ".LH..", ".L..L", "..L.L", "..LL.", "..M.."];
const PAD: Grid = ["..LLLL..", ".LLLLLM.", "LLLLMNMM", ".MLLMMM.", "..MMMM.."];
const BLOOM: Grid = [".pp.pp.", "ppqqqpp", ".pqqqp.", "..ppp.."];
const TWIG: Grid = ["G.....", ".GH...", "..HGG.", "...I.H"];

/** Its tiles. */
function drawTiles(): TileSet {
	return {
		...nameSlabs(drawMud),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks("crack", CRACKS),
		...nameMarks("moss", [
			drawPatch(
				[
					[10, 12, 8, 6],
					[19, 17, 7, 5],
				],
				"LMN",
				211,
			),
			drawScatter([
				[REED, 5, 8],
				[REED, 10, 5],
				[PAD, 18, 20],
			]),
			drawPatch([[17, 20, 11, 6]], "LMN", 212),
		]),
		...nameMarks("chips", [
			drawScatter([
				[TWIG, 7, 10],
				[PAD, 18, 18],
			]),
			drawScatter([
				[PAD, 9, 11],
				[BLOOM, 10, 9],
			]),
			drawScatter([
				[TWIG, 20, 8],
				[REED, 9, 17],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawFace(3)),
		...halves("post", drawPost()),
		...halves("niche", drawNiche()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(1)),
		"vein-0": drawPods([
			[8, 15, 4],
			[18, 21, 5],
			[26, 13, 3.4],
		]),
		"vein-1": drawPods([
			[12, 19, 5],
			[22, 13, 4],
		]),
		"vein-2": drawPods([[16, 17, 5.4]]),
		...halves("pillar", drawPillar()),
	};
}

/** Its colors: brown mud, the green of what grows on it and the amber of the fireflies. */
const PALETTE: Palette = {
	...SHADES,
	1: "#fffcc8",
	2: "#ffd858",
	3: "#d88c30",
	a: "#483a36",
	b: "#50413a",
	c: "#3c3032",
	d: "#2c2428",
	e: "#56683a",
	f: "#705a48",
	k: "#3c482e",
	A: "#b0bca8",
	B: "#94a494",
	C: "#647874",
	D: "#3a484c",
	E: "#283438",
	G: "#a08058",
	H: "#745840",
	I: "#503c34",
	J: "#34282c",
	L: "#98b458",
	M: "#5c803c",
	N: "#385434",
	T: "#c4d0b8",
	U: "#94a494",
	V: "#647874",
	X: "#0c1210",
	Y: "#18241c",
	Z: "#141c1c",
	p: "#ffd0e0",
	q: "#f090a8",
};

/** Its doors: trunks side by side, tied across with creepers. */
const DOOR: DoorLook = {
	leaf: (x, y) => {
		if (Math.abs(y - 18) < 3 || Math.abs(y - 46) < 3) {
			let isKnot = x % 16 < 5;
			if (Math.abs((y % 28) - 18) === 2) return "0";
			return isKnot ? "w" : "i";
		}
		let across = x % 8;
		if (across === 7) return "0";
		if (y < 3 + ((x >> 3) % 3) * 2) return "0";
		return band(
			across,
			[
				[2, "h"],
				[5, "m"],
			],
			"d",
		);
	},
	colors: {
		0: "#14111d",
		h: "#a88860",
		m: "#7c6048",
		d: "#54403a",
		i: "#5c803c",
		w: "#a8c868",
	},
};

/** The look of the style. */
export const SWAMP_LOOK: StyleLook = {
	door: DOOR,
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#0d2022", strength: 0.95 },
			vein: {
				reach: [
					[22, 1],
					[30, 0.7],
					[38, 0.4],
					[46, 0.18],
				],
				tint: "#ffd060",
				rings: [
					[9, 0.24],
					[18, 0.15],
					[30, 0.08],
				],
				pace: 0.3,
			},
			floor: null,
		},
	}),
};
