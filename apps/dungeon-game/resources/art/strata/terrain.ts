/**
 * What covers the floor of a stratum and changes how it is walked: water, poison, lava, ice, snow and
 * thickets. A map of keys says where each one is, and every patch closes its own shore.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";

import { TILE as UNITS } from "~/app/services/game/floor";

import type { Placement } from "../layout";
import type { Grid, Palette } from "../sprite";
import type { Family } from "../tileset";

import { band, grain, Sketch, TILE } from "../sketch";
import { familyOf } from "../tileset";

import { drift, swell } from "./texture";

/** What a terrain does to whoever steps on it, for the rules to read. */
export interface TerrainEffect {
	/** Its key in a map of terrain. */
	key: string;
	/** Nobody walks on it. Arrows and spells go over it. */
	solid?: true;
	/** Steps on it are slower. */
	slows?: true;
	/** It takes stamina from whoever stays on it. */
	drains?: true;
	/** It covers whoever stands in it. */
	hides?: true;
	/** Lightning spreads over the whole patch. */
	conducts?: true;
	/** It gives light. */
	glows?: true;
}

/** Every terrain, with the key that stands for it in a map and what it does. */
export const TERRAINS = {
	water: { key: "~", slows: true, conducts: true },
	deep: { key: "w", solid: true, conducts: true },
	poison: { key: "%", drains: true },
	thicket: { key: '"', hides: true },
	lava: { key: "l", solid: true, glows: true },
	ice: { key: "i" },
	snow: { key: "n" },
} as const satisfies Readonly<Record<string, TerrainEffect>>;

/** The key of a plate of spikes, which shares the map with the terrain. */
const SPIKES_KEY = "^";

/** A terrain by name. */
export type TerrainId = keyof typeof TERRAINS;

/** How many moments the drawing of a terrain has. Water moves whole; poison and lava only bubble. */
export const TERRAIN_FRAMES = 4;

const MOVING: ReadonlySet<TerrainId> = new Set<TerrainId>(["water", "deep"]);

/** The places around a tile, clockwise from the north, each one a bit of its mask. */
const AROUND = [
	[0, -1],
	[1, -1],
	[1, 0],
	[1, 1],
	[0, 1],
	[-1, 1],
	[-1, 0],
	[-1, -1],
] as const;

/** Drops the corners that a missing side already leaves out, so equal shores share a tile. */
function tidy(mask: number): number {
	let has = (bit: number) => (mask & (1 << (bit % 8))) > 0;
	return AROUND.reduce((sum, _, bit) => {
		let isCorner = bit % 2 === 1;
		let stays = has(bit) && (!isCorner || (has(bit - 1) && has(bit + 1)));
		return stays ? sum + (1 << bit) : sum;
	}, 0);
}

/** Every shape a place of a patch can have. */
const MASKS = [...new Set(Array.from({ length: 256 }, (_, mask) => tidy(mask)))];

/** How much of a tile the ground keeps on an open side, and how round the corners are, in pixels. */
const SHORE = { keeps: 3, round: 11 } as const;

/** How far inside its patch a pixel is; under 0 it is ground. */
function depthAt(mask: number, x: number, y: number): number {
	let isOpen = (bit: number) => (mask & (1 << bit)) === 0;
	let last = TILE - 1;
	let ripple = (along: number) => Math.sin((along / TILE) * Math.PI * 4) * 0.9;
	let sides = [
		{ bit: 0, far: y + ripple(x) },
		{ bit: 2, far: last - x + ripple(y) },
		{ bit: 4, far: last - y + ripple(x) },
		{ bit: 6, far: x + ripple(y) },
	];
	let depth = 16;
	for (let { bit, far } of sides) if (isOpen(bit)) depth = Math.min(depth, far - SHORE.keeps);
	let corners = [
		{ bit: 1, across: last - x, down: y },
		{ bit: 3, across: last - x, down: last - y },
		{ bit: 5, across: x, down: last - y },
		{ bit: 7, across: x, down: y },
	];
	for (let { across, bit, down } of corners) {
		let [before, after] = [isOpen(bit - 1), isOpen((bit + 1) % 8)];
		if (before && after) {
			let reach = SHORE.keeps + SHORE.round;
			if (across < reach && down < reach) {
				depth = Math.min(depth, SHORE.round - Math.hypot(reach - across, reach - down));
			}
		} else if (!before && !after && isOpen(bit)) {
			depth = Math.min(depth, Math.hypot(across, down) - SHORE.keeps);
		}
	}
	return depth;
}

/**
 * The key of a pixel of a terrain, from how deep in the patch it is and the moment. Water repeats
 * every tile, and the ones that stay still every two, so their places go from 0 to 63.
 */
type Paint = (depth: number, x: number, y: number, moment: number) => string | null;

/** A net of light that moves over water, whole on every tile and over the four moments. */
function netAt(x: number, y: number, moment: number, turns = 1): number {
	let full = Math.PI * 2;
	let [across, down] = [(x / TILE) * full, (y / TILE) * full];
	let phase = (moment / TERRAIN_FRAMES) * full;
	let one = Math.sin(across * turns + 1.5 * Math.sin(down + phase) + phase);
	let other = Math.sin(down * 2 + 1.3 * Math.sin(across - phase));
	return Math.abs(one + other);
}

/** Clear water that covers the ankles: what is under it shows. */
const paintWater: Paint = (depth, x, y, moment) => {
	if (depth < -1) return null;
	if (depth < 0) return "o";
	let foam = 1.6 + Math.sin(((x + y) / TILE) * Math.PI * 4 + moment * 1.6) * 0.8;
	if (depth < foam) return "f";
	if (depth < foam + 1) return "l";
	let net = netAt(x, y, moment);
	if (net < 0.13) return "l";
	return net < 0.3 ? "m" : "w";
};

/** Water with no bottom in sight, under a step of stone. */
const paintDeep: Paint = (depth, x, y, moment) => {
	if (depth < -1) return null;
	if (depth < 1) return "e";
	if (depth < 2) return "o";
	if (depth < 5) return "s";
	let net = netAt(x, y, moment, 2);
	if (net < 0.1) return "m";
	return drift(x, y, 3) > 0.62 ? "d" : "w";
};

/** A thick pool with slow currents in it. */
const paintPoison: Paint = (depth, x, y) => {
	if (depth < -1) return null;
	if (depth < 0) return "o";
	if (depth < 2) return "r";
	let current = swell(x, y, 1) + Math.sin((y / TILE) * Math.PI * 2 + swell(x, y, 2) * 5) * 0.16;
	if (Math.abs(current - 0.62) < 0.018) return "l";
	return current < 0.42 ? "d" : "p";
};

/** Molten rock that shows between the plates of its crust. */
const paintLava: Paint = (depth, x, y) => {
	if (depth < -2) return null;
	if (depth < -1) return "k";
	if (depth < 0) return "o";
	if (depth < 1.6) return "h";
	if (depth < 3) return "y";
	let seam = Math.abs(swell(x, y, 5) - swell(x, y, 6));
	if (depth < 5) return seam < 0.1 ? "y" : "f";
	return band(
		seam,
		[
			[0.03, "h"],
			[0.07, "y"],
			[0.13, "f"],
			[0.18, "r"],
		],
		swell(x, y, 7) > 0.66 ? "C" : "c",
	);
};

/** A frozen pool: smooth, with long lines of light and cracks inside. */
const paintIce: Paint = (depth, x, y) => {
	if (depth < -1) return null;
	if (depth < 0) return "o";
	if (depth < 1.5) return "h";
	let glare = (x + y * 2) % (TILE * 2);
	let isGlare = glare < 4 || (glare > 7 && glare < 9);
	if (isGlare && swell(x, y, 11) > 0.4) return "l";
	if (Math.abs(swell(x, y, 8) - swell(x, y, 9)) < 0.012 && depth > 4) return "h";
	return swell(x, y, 10) > 0.6 ? "d" : "i";
};

/** Snow deep enough to sink in, with a shaded rim. */
const paintSnow: Paint = (depth, x, y) => {
	if (depth < -1) return null;
	if (depth < 0) return "o";
	if (depth < 2) return y % TILE > 16 ? "d" : "s";
	let slope = swell(x, y, 12);
	let next = swell(x, (y + 2) % (TILE * 2), 12);
	if (slope > 0.55 && next <= 0.55) return "s";
	if (slope > 0.55) return "h";
	return grain(x, y, 134) < 0.02 ? "s" : "w";
};

/** How each flat terrain is painted, and its colors; the ones of water let the floor through. */
const LOOKS: Readonly<Record<Exclude<TerrainId, "thicket">, { paint: Paint; palette: Palette }>> = {
	water: {
		paint: paintWater,
		palette: {
			o: "#0c223488",
			f: "#d4f6ffd8",
			l: "#94e0f4b8",
			m: "#4cb4d8a0",
			w: "#2484b088",
		},
	},
	deep: {
		paint: paintDeep,
		palette: {
			e: "#8c7a64",
			o: "#0a1420",
			s: "#0c2438",
			m: "#2f7c9c",
			w: "#123c58",
			d: "#0e3049",
		},
	},
	poison: {
		paint: paintPoison,
		palette: {
			o: "#1a1028",
			r: "#8c50a8",
			h: "#f0c8ff",
			b: "#b874d8",
			l: "#9458b4",
			p: "#6c3c8c",
			d: "#4c2a6c",
		},
	},
	lava: {
		paint: paintLava,
		palette: {
			k: "#120e1488",
			o: "#1c1014",
			h: "#fff4b0",
			b: "#ff9434",
			y: "#ffc040",
			f: "#f46c24",
			r: "#a83020",
			c: "#4c1c20",
			C: "#662824",
		},
	},
	ice: {
		paint: paintIce,
		palette: {
			o: "#1c2c54",
			h: "#e8faff",
			l: "#c0e8fa",
			i: "#84bce4",
			d: "#6ca4d4",
		},
	},
	snow: {
		paint: paintSnow,
		palette: { o: "#30406c", h: "#ffffff", w: "#e6f0fc", s: "#c0d4f0", d: "#94acd8" },
	},
};

/** How many thickets there are, and the moments of one that something moves in. */
const THICKETS = { variants: 2, frames: 3 } as const;

/** Tall ferns that cover a figure up to its head, leaning when something moves behind them. */
function drawThicket(variant: number, moment: number): Sketch {
	let sketch = new Sketch(TILE * 2);
	let lean = [0, 2.6, -2.6][moment]!;
	let stems = Array.from({ length: 11 }, (_, index) => ({
		foot: 1.5 + index * 2.9,
		height: 38 + grain(index, variant, 135) * 18 - Math.abs(index - 5) * 1.8,
		bend: (grain(index, variant, 136) - 0.5) * 9,
		row: grain(index, variant, 137) * 4,
	})).sort((one, other) => one.row - other.row);
	for (let { bend, foot, height, row } of stems) {
		let base = 58 + row;
		for (let up = 0; up < height; up++) {
			let share = up / height;
			let middle = foot + (bend + lean) * share ** 1.6;
			let half = 1.2 + Math.sin(Math.min(1, share * 1.25) * Math.PI) * 4.2;
			if (up % 4 === 3) half *= 0.45;
			for (let x = Math.floor(middle - half - 1); x <= middle + half + 1; x++) {
				let off = Math.abs(x - middle);
				let key = band(
					share + (x < middle ? 0.18 : -0.05),
					[
						[0.35, "d"],
						[0.68, "m"],
						[0.95, "l"],
					],
					"h",
				);
				if (off > half) key = "o";
				else if (off < 0.7) key = "d";
				sketch.fill(x, Math.round(base - up), 1, 1, key);
			}
		}
	}
	return sketch.fill(3, 61, 26, 2, "s");
}

const THICKET_COLORS: Palette = {
	o: "#0f1f1c",
	s: "#0a08187a",
	d: "#2c5a3a",
	m: "#4c8844",
	l: "#7cb850",
	h: "#c0e078",
};

/** The ones that bubble, with the largest size of a bubble. */
const BUBBLING: Readonly<Partial<Record<TerrainId, number>>> = { poison: 4.6, lava: 5.4 };

/** A bubble that grows and bursts, by its moment. */
function drawBubble(size: number, moment: number): Grid {
	let small = [21, 11] as const;
	return new Sketch()
		.each((x, y) => {
			for (let [cx, cy, largest, age] of [
				[12, 18, size, moment],
				[...small, size * 0.6, (moment + 2) % TERRAIN_FRAMES],
			] as const) {
				let far = Math.hypot(x - cx, y - cy);
				if (age === 3) {
					if (far > largest + 1 || far < largest - 0.4) continue;
					return (x + y) % 3 === 0 ? "h" : null;
				}
				let half = (largest * (age + 1)) / 3;
				if (far > half + 0.6) continue;
				if (far > half - 0.6) return "o";
				return x - cx + (y - cy) < -half * 0.4 ? "h" : "b";
			}
			return null;
		})
		.tile();
}

/** The name of the tile of a flat terrain: by its moment if it moves, or by the place it repeats at. */
function tileOf(terrain: TerrainId, mask: number, index: number): string {
	return `${terrain}-${mask}-${index}`;
}

/** Draws the tiles of a terrain: every shore it can have, at every moment. */
export function drawTerrain(terrain: TerrainId): Family {
	let tiles: Record<string, Grid> = {};
	if (terrain === "thicket") {
		for (let variant = 0; variant < THICKETS.variants; variant++) {
			for (let moment = 0; moment < THICKETS.frames; moment++) {
				let sketch = drawThicket(variant, moment);
				tiles[`thicket-${variant}-${moment}-upper`] = sketch.tile(0);
				tiles[`thicket-${variant}-${moment}-lower`] = sketch.tile(1);
			}
		}
		return familyOf(tiles, THICKET_COLORS);
	}
	let { paint, palette } = LOOKS[terrain];
	let isMoving = MOVING.has(terrain);
	for (let mask of MASKS) {
		let depths = Array.from({ length: TILE * TILE }, (_, at) =>
			depthAt(mask, at % TILE, Math.floor(at / TILE)),
		);
		for (let index = 0; index < TERRAIN_FRAMES; index++) {
			let [left, top] = isMoving ? [0, 0] : [(index % 2) * TILE, (index >> 1) * TILE];
			tiles[tileOf(terrain, mask, index)] = new Sketch()
				.each((x, y) => paint(depths[y * TILE + x]!, left + x, top + y, isMoving ? index : 0))
				.tile();
		}
	}
	let bubble = BUBBLING[terrain];
	for (let moment = 0; bubble !== undefined && moment < TERRAIN_FRAMES; moment++) {
		tiles[`${terrain}-bubble-${moment}`] = drawBubble(bubble, moment);
	}
	return familyOf(tiles, palette);
}

/** The terrain of a room as tiles. */
export interface TerrainLayout {
	/** What lies on the floor, once for each of the four moments. */
	flat: ReadonlyArray<ReadonlyArray<Placement>>;
	/** The thickets, which figures stand behind, by the row of floor they grow on. */
	standing: ReadonlyArray<Placement>;
	/** The upper left corner of each plate of spikes, whose moment the room decides. */
	spikes: ReadonlyArray<Vector>;
	/** The middle of what glows, spread so a whole lake is lit by a few lights. */
	lights: ReadonlyArray<Vector>;
}

/** How far from each other the lights of a patch are, in units. */
const LIGHTS_APART = 38;

/** Lays out a map of terrain, whose rows have a key for each place and a dot where the floor is bare. */
export function layTerrain(map: ReadonlyArray<string>): TerrainLayout {
	let names = Object.fromEntries(
		Object.entries(TERRAINS).map(([name, { key }]) => [key, name as TerrainId]),
	);
	let at = (column: number, row: number) => {
		let line = map[Math.min(map.length - 1, Math.max(0, row))]!;
		return line[Math.min(line.length - 1, Math.max(0, column))]!;
	};
	let flat: Placement[][] = Array.from({ length: TERRAIN_FRAMES }, () => []);
	let standing: Placement[] = [];
	let spikes: Vector[] = [];
	let lights: Vector[] = [];
	for (let [row, line] of map.entries()) {
		for (let [column, key] of Array.from(line).entries()) {
			let terrain = names[key];
			let place = { x: column * UNITS, y: row * UNITS };
			if (key === SPIKES_KEY) spikes.push(place);
			if (terrain === undefined) continue;
			if (terrain === "thicket") {
				let name = `thicket-${grain(column, row, 138) < 0.5 ? 0 : 1}-0`;
				standing.push({ tile: `${name}-upper`, x: place.x, y: place.y - UNITS });
				standing.push({ tile: `${name}-lower`, ...place });
				continue;
			}
			let mask = tidy(
				AROUND.reduce(
					(sum, [x, y], bit) => (at(column + x, row + y) === key ? sum + (1 << bit) : sum),
					0,
				),
			);
			let turn = grain(column, row, 139);
			for (let [moment, tiles] of flat.entries()) {
				let index = MOVING.has(terrain) ? moment : (column % 2) + (row % 2) * 2;
				tiles.push({ tile: tileOf(terrain, mask, index), ...place });
				if (BUBBLING[terrain] === undefined || mask !== 255 || turn > 0.3) continue;
				let age = (moment + Math.floor(turn * 40)) % TERRAIN_FRAMES;
				tiles.push({ tile: `${terrain}-bubble-${age}`, ...place });
			}
			let middle = { x: place.x + UNITS / 2, y: place.y + UNITS / 2 };
			let isFar = lights.every(({ x, y }) => Math.hypot(x - middle.x, y - middle.y) > LIGHTS_APART);
			if ("glows" in TERRAINS[terrain] && isFar) lights.push(middle);
		}
	}
	return { flat, standing, spikes, lights };
}
