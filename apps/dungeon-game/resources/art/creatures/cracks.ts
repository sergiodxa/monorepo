/**
 * The cracks of whoever is made of something hard. They are lines over a body, drawn once for each step and
 * laid over the drawings there already are, wherever those have a body under them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { FoeSpecies } from "~/app/services/game/types";

import { HEADS } from "./heads";

/** How many steps the cracks go through as the life goes down. */
export const CRACK_STEPS = 3;

/** A line through some points: across from the middle of the body and up from its feet, as shares of its height. */
type Line = ReadonlyArray<readonly [x: number, y: number]>;

/** The lines that open on each step, over the ones before. */
type Pattern = readonly [ReadonlyArray<Line>, ReadonlyArray<Line>, ReadonlyArray<Line>];

/** Who cracks, and how. */
interface Cracked {
	pattern: Pattern;
	/** The inside of a crack, and the edge that catches the light. */
	dark: string;
	edge: string;
	/** What shines through from the second step on, or null for a body with nothing inside. */
	light: string | null;
}

/** From a shoulder to the belly, for whoever stands on two legs. */
const STANDING: Pattern = [
	[
		[
			[-0.36, 0.7],
			[-0.25, 0.64],
			[-0.22, 0.54],
			[-0.1, 0.49],
		],
		[
			[-0.25, 0.64],
			[-0.15, 0.7],
		],
	],
	[
		[
			[0.3, 0.66],
			[0.22, 0.55],
			[0.23, 0.43],
			[0.08, 0.36],
		],
		[
			[0.23, 0.43],
			[0.34, 0.36],
		],
		[
			[0.12, 1],
			[0.07, 0.92],
			[0.13, 0.86],
		],
	],
	[
		[
			[-0.1, 0.49],
			[0, 0.53],
			[0.06, 0.45],
			[0.08, 0.36],
			[-0.02, 0.28],
		],
		[
			[-0.2, 0.32],
			[-0.12, 0.2],
			[-0.18, 0.04],
		],
		[
			[0.16, 0.26],
			[0.22, 0.14],
			[0.15, 0.03],
		],
		[
			[-0.1, 0.96],
			[-0.12, 0.87],
			[-0.2, 0.82],
		],
	],
];

/** Along the back and down the legs, for whoever is longer than tall. */
const LOW: Pattern = [
	[
		[
			[-0.5, 0.72],
			[-0.32, 0.6],
			[-0.26, 0.44],
		],
		[
			[-0.32, 0.6],
			[-0.16, 0.64],
		],
	],
	[
		[
			[0.12, 0.86],
			[0.16, 0.66],
			[0.3, 0.52],
			[0.3, 0.38],
		],
		[
			[0.16, 0.66],
			[0.02, 0.56],
		],
	],
	[
		[
			[-0.26, 0.44],
			[-0.1, 0.4],
			[0.02, 0.56],
		],
		[
			[-0.6, 0.4],
			[-0.52, 0.22],
			[-0.56, 0.06],
		],
		[
			[0.3, 0.38],
			[0.42, 0.24],
			[0.4, 0.06],
		],
	],
];

/** The other way around, so two who stand together do not crack alike. */
const TURNED = STANDING.map((lines) =>
	lines.map((line) => line.map(([x, y]) => [-x, y] as const)),
) as unknown as Pattern;

/** What each one is made of. */
const STONE = { dark: "#1c1820", edge: "#d8d0c8" } as const;
const METAL = { dark: "#241010", edge: "#ffe8b0" } as const;
const MARBLE = { dark: "#3c3848", edge: "#ffffff", light: null } as const;

/** Whoever is stone, metal, crystal or marble all the way in. Flesh is never here. */
export const CRACKED: Readonly<Partial<Record<FoeSpecies, Cracked>>> = {
	talos: { ...METAL, pattern: STANDING, light: "#fff0a0" },
	guardian: { ...STONE, pattern: TURNED, light: "#c8f8ff" },
	golem: { ...STONE, pattern: TURNED, light: "#ff9030" },
	"iron-golem": { ...METAL, pattern: STANDING, light: "#ff8028" },
	"crystal-golem": { dark: "#28305c", edge: "#ffffff", pattern: TURNED, light: "#fffbe0" },
	"empty-armor": { ...METAL, dark: "#0c0a18", pattern: TURNED, light: "#a890ff" },
	gargoyle: { ...STONE, pattern: STANDING, light: null },
	automaton: { ...METAL, pattern: TURNED, light: "#7ce8ff" },
	"bronze-hound": { ...METAL, pattern: LOW, light: "#7ce8ff" },
	"bronze-owl": { ...METAL, pattern: STANDING, light: "#7ce8ff" },
	turret: { ...METAL, pattern: STANDING, light: "#ffb038" },
	"mosaic-guard": { ...MARBLE, pattern: STANDING },
	"marble-dancer": { ...MARBLE, pattern: TURNED },
};

/** The height a body has to pass for its cracks to be wide enough to be lit from side to side, in units. */
const LARGE = 60;

/** The part of each line of a thin crack that is lit, which leaves its ends dark. */
const LIT = { from: 0.2, to: 0.85 } as const;

/** How far a line strays from straight between two of its points, as a share of the body. */
const STRAYS = 0.022;

/** The letter each part of a crack is written with. */
const KEYS = { d: "inside", e: "edge", l: "light" } as const;

/** The drawing of a step of the cracks, with the feet of the body as its anchor. */
export interface CrackDrawing {
	/** The cracks without their light, and the light by itself, of the same size. */
	body: Bitmap<"inside" | "edge" | "light">;
	light: Bitmap<"inside" | "edge" | "light"> | null;
}

/** Every pixel a line goes through, over a body of a height with its feet at a point. */
function pixelsOf(
	line: Line,
	feet: { x: number; y: number },
	tall: number,
): [x: number, y: number][] {
	return line.slice(1).flatMap(([toX, toY], at) => {
		let [fromX, fromY] = line[at]!;
		let steps = Math.max(
			1,
			Math.round(Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY)) * tall),
		);
		return Array.from({ length: steps + 1 }, (_, step): [number, number] => {
			let share = step / steps;
			let [x, y] = [fromX + (toX - fromX) * share, fromY + (toY - fromY) * share];
			return [Math.round(feet.x + x * tall), Math.round(feet.y - y * tall)];
		});
	});
}

/** The points of a line with one more between every two, off to a side and then to the other. */
function jagged(line: Line): Line {
	return line.flatMap((point, at) => {
		let next = line[at + 1];
		if (next === undefined) return [point];
		let side = at % 2 === 0 ? STRAYS : -STRAYS;
		return [point, [(point[0] + next[0]) / 2 + side, (point[1] + next[1]) / 2 + side] as const];
	});
}

/** Draws the cracks of a species up to a step, from 1 to {@link CRACK_STEPS}, or null for one that never cracks. */
export function drawCracks(species: FoeSpecies, step: number): CrackDrawing | null {
	let cracked = CRACKED[species];
	if (cracked === undefined) return null;
	let tall = HEADS[species as keyof typeof HEADS];
	let [width, height] = [Math.ceil(tall * 1.6), Math.ceil(tall * 1.1)];
	let feet = { x: Math.floor(width / 2), y: Math.ceil(tall * 1.05) };
	let body = Array.from({ length: height }, () => Array<string>(width).fill("."));
	let light = body.map((row) => [...row]);
	let isLarge = tall > LARGE;
	let shines = cracked.light !== null && step > 1;
	let put = (grid: string[][], x: number, y: number, key: string) => {
		if (grid[y]?.[x] !== undefined) grid[y][x] = key;
	};
	let lines = cracked.pattern
		.slice(0, step)
		.flat()
		.map((line) => pixelsOf(jagged(line), feet, tall));
	let around = isLarge ? [-1, 0, 1] : [0];
	for (let [x, y] of lines.flat()) {
		if (!shines) put(body, x + around.length - 1, y + around.length, "e");
	}
	for (let [x, y] of lines.flat()) {
		for (let across of around) for (let down of around) put(body, x + across, y + down, "d");
	}
	if (shines) {
		for (let line of lines) {
			let lit = line.slice(Math.floor(line.length * LIT.from), Math.ceil(line.length * LIT.to));
			for (let [x, y] of lit) put(light, x, y, "l");
		}
	}
	let { dark, edge } = cracked;
	let palettes = { default: { inside: dark, edge, light: cracked.light ?? dark } };
	let bitmapOf = (rows: string[][]) =>
		Bitmap.parse(
			rows.map((row) => row.join("")),
			{ anchor: feet, palettes, keys: KEYS },
		);
	return { body: bitmapOf(body), light: shines ? bitmapOf(light) : null };
}
