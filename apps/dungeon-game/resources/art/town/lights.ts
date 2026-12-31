/**
 * What gives light in the town, found from the tiles it is made of: lamps, windows, the forge, the
 * church's glass, the crystals, and the braziers and the glow at the dungeon's entrance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";

import type { Placement } from "../layout";
import type { Ring } from "../room";
import type { Tiles } from "../tileset";

import { grain } from "../sketch";
import { drawn, rowsIn } from "../tileset";

import { TOWN_PALETTE } from "./palette";

/** The color of each kind of light, and how it weakens from its middle outward, in units. */
export const TOWN_LIGHTS = {
	lamp: {
		tint: "#ffc070",
		rings: [
			[16, 0.9],
			[28, 0.62],
			[40, 0.4],
			[54, 0.22],
			[68, 0.1],
		],
	},
	torch: {
		tint: "#ffb060",
		rings: [
			[12, 0.95],
			[22, 0.62],
			[34, 0.36],
			[48, 0.15],
		],
	},
	window: {
		tint: "#ffbe64",
		rings: [
			[9, 0.8],
			[16, 0.4],
			[24, 0.18],
		],
	},
	garland: {
		tint: "#ffbe64",
		rings: [
			[8, 0.7],
			[15, 0.34],
			[24, 0.14],
		],
	},
	stained: {
		tint: "#e0a0ff",
		rings: [
			[12, 0.8],
			[22, 0.42],
			[34, 0.18],
		],
	},
	forge: {
		tint: "#ff8c46",
		rings: [
			[18, 0.95],
			[32, 0.6],
			[46, 0.34],
			[60, 0.14],
		],
	},
	brazier: {
		tint: "#ffb468",
		rings: [
			[22, 1],
			[38, 0.78],
			[54, 0.54],
			[72, 0.32],
			[92, 0.15],
		],
	},
	entrance: {
		tint: "#8cd0ff",
		rings: [
			[38, 1],
			[54, 0.72],
			[74, 0.48],
			[98, 0.28],
			[122, 0.12],
		],
	},
	crystal: {
		tint: "#4a9cff",
		rings: [
			[6, 0.6],
			[11, 0.28],
			[18, 0.1],
		],
	},
	mushroom: {
		tint: "#5ce0c4",
		rings: [
			[18, 0.95],
			[32, 0.66],
			[46, 0.4],
			[60, 0.18],
		],
	},
	hero: {
		tint: "#b4c8ff",
		rings: [
			[20, 0.34],
			[32, 0.2],
			[44, 0.09],
		],
	},
} as const satisfies Readonly<Record<string, { tint: string; rings: ReadonlyArray<Ring> }>>;

/** A kind of light. */
export type TownLightKind = keyof typeof TOWN_LIGHTS;

/** A light of the town. */
export interface TownLight extends Vector {
	kind: TownLightKind;
	/** When it comes on at dusk, from 0 to 1, or null when it is always on. */
	turn: number | null;
}

/** A tile drawn over another one while it is lit. */
export interface LitTile extends Placement {
	turn: number;
}

/** The turn of something that is lit at dusk, by its place. */
function turnOf({ x, y }: Vector): number {
	return grain(Math.round(x), Math.round(y), 171);
}

/** The keys that glass takes when there is light behind it; everything else stays clear. */
const LIT: Readonly<Record<string, string>> = { N: "A", O: "u", P: "v" };

/** The lit glass of every window, and of the lamps, from the tiles that have some. */
export function litTiles(tiles: Tiles): Tiles {
	let glass = Object.entries(tiles).filter(([name]) => /^(window|dormer|lamp|tower)-/.test(name));
	return Object.fromEntries(
		glass.map(([name, tile]) => {
			let lit = rowsIn(tile, TOWN_PALETTE).map((row) =>
				row.replace(/[^NOP]/g, ".").replace(/[NOP]/g, (key) => LIT[key]!),
			);
			return [`lit-${name}`, drawn(lit, TOWN_PALETTE)];
		}),
	);
}

/** Where the middle of a light is from the upper left corner of the tile it comes with. */
const SOURCES: ReadonlyArray<readonly [name: RegExp, kind: TownLightKind, x: number, y: number]> = [
	[/^window-/, "window", 8, 8],
	[/^dormer-.*-0-0$/, "window", 16, 19],
	[/^lamp-0-0$/, "lamp", 8, 14],
	[/^lamp-wall-/, "lamp", 8, 9],
	[/^lamp-(garland|tree-)/, "garland", 8, 5],
	[/^door-open-0-1$/, "window", 8, 8],
	[/^wall-torch$/, "torch", 8, 5],
	[/^tower-1-0$/, "window", 16, 84],
	[/^stained-0-0$/, "stained", 8, 16],
	[/^rose$/, "stained", 8, 8],
	[/^forge-0-0$/, "forge", 16, 20],
	[/^hearth-1-2$/, "forge", 8, 8],
	[/^lantern-lit$/, "lamp", 8, 8],
	[/^tent-1-1$/, "lamp", 8, 8],
	[/^brazier-0-1$/, "brazier", 8, 2],
	[/^vein-/, "crystal", 8, 8],
	[/^sprout-/, "crystal", 8, 8],
	[/^entrance-2-3$/, "entrance", 8, 8],
];

/** The kinds that wait for the dusk. */
const WAITING: ReadonlySet<TownLightKind> = new Set<TownLightKind>([
	"lamp",
	"torch",
	"window",
	"garland",
	"stained",
]);

/** Whether somebody is home behind a window: some stay dark all night. */
function isInUse(place: Vector): boolean {
	return grain(Math.round(place.x), Math.round(place.y), 172) > 0.25;
}

/** The lights that come with some tiles. */
export function lightsOf(tiles: ReadonlyArray<Placement>): TownLight[] {
	return tiles.flatMap(({ tile, x, y }) => {
		let source = SOURCES.find(([name]) => name.test(tile));
		if (source === undefined) return [];
		let [, kind, across, down] = source;
		if (kind === "window" && !tile.startsWith("tower-") && !isInUse({ x, y })) return [];
		let turn = WAITING.has(kind) ? turnOf({ x, y }) : null;
		return [{ kind, turn, x: x + across, y: y + down }];
	});
}

/** The tiles to draw over some others while their light is on, at the same moment as that light. */
export function litOver(tiles: ReadonlyArray<Placement>): LitTile[] {
	let corner: Vector = { x: 0, y: 0 };
	return tiles.flatMap(({ tile, x, y }) => {
		if (/^(window-|lamp-(wall|garland|tree)|wall-torch|tower-1-0)|-0-0$/.test(tile))
			corner = { x, y };
		if (!/^(window|dormer|lamp)-|^wall-torch$|^tower-[12]-[45]$/.test(tile)) return [];
		if (/^(window|dormer)-/.test(tile) && !isInUse(corner)) return [];
		return [{ tile: `lit-${tile}`, x, y, turn: turnOf(corner) }];
	});
}
