/**
 * Every stratum of the dungeon, whole: its walls and floor, what covers it, its traps, its doors and
 * the pieces of its boss's room, all on one tilesheet. The Abyss mixes any two of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";
import type { TileSet } from "../tiles";

import { DUNGEON_PALETTES, DUNGEON_TILES } from "../tiles";

import type { Kit } from "./kit";
import type { Glow, Stratum, StratumId } from "./stratum";
import type { TerrainId } from "./terrain";
import type { Ways } from "./ways";

import { drawDoors, drawSeals } from "./doors";
import { createForest } from "./forest";
import { createForge } from "./forge";
import { createFrozen } from "./frozen";
import { drawHazards } from "./hazards";
import { joinKits, mixPaint } from "./kit";
import { drawRemains } from "./remains";
import { drawBreaking } from "./rubble";
import { createRuins } from "./ruins";
import { drawStory, wakeVeins } from "./story";
import { drawTerrain } from "./terrain";
import { drawWays } from "./ways";

/** The terrain each stratum has. */
export const STRATUM_TERRAINS: Readonly<Record<StratumId, ReadonlyArray<TerrainId>>> = {
	caves: [],
	forest: ["poison", "thicket"],
	ruins: ["water", "deep"],
	forge: ["lava"],
	frozen: ["ice", "snow"],
};

/** The caves as a stratum, with today's tiles and today's light, in one of their sets of colors. */
function createCaves(colors = 0): Stratum {
	return {
		tiles: DUNGEON_TILES,
		palette: DUNGEON_PALETTES[colors % DUNGEON_PALETTES.length]!,
		light: {
			night: { color: "#06050f", strength: 0.95 },
			vein: {
				reach: [
					[28, 1],
					[34, 0.7],
					[40, 0.4],
					[46, 0.18],
				],
				tint: "#58c8ff",
				rings: [
					[9, 0.24],
					[18, 0.14],
					[30, 0.07],
				],
				pace: 0.175,
			},
			floor: null,
		},
	};
}

/** Draws the walls and the floor of each stratum. */
const DRAWN: Readonly<Record<StratumId, (colors?: number) => Stratum>> = {
	caves: createCaves,
	forest: createForest,
	ruins: createRuins,
	forge: createForge,
	frozen: createFrozen,
};

/** A stratum with everything its rooms can hold. */
export interface WholeStratum extends Stratum {
	terrains: ReadonlyArray<TerrainId>;
	ways: Ways;
}

/** Adds terrain, traps, doors and broken pillars to some walls and a floor. */
function complete(
	{ light, palette, tiles }: Stratum,
	id: StratumId,
	terrains: ReadonlyArray<TerrainId>,
): WholeStratum {
	let kit = joinKits(
		{ tiles: { ...tiles, ...drawBreaking(tiles), ...wakeVeins(tiles) }, palette },
		...terrains.map(drawTerrain),
		drawHazards(palette),
		drawDoors(id),
		drawSeals(),
		drawStory(),
		drawRemains(),
	);
	return { ...kit, light, terrains, ways: drawWays(palette) };
}

/**
 * Draws a stratum. It takes a while, so a floor asks for it once and keeps it. The caves come in as
 * many sets of colors as their floors have.
 */
export function createStratum(id: StratumId, colors = 0): WholeStratum {
	return complete(DRAWN[id](colors), id, STRATUM_TERRAINS[id]);
}

/** The tiles that belong to the floor; the rest are walls and what stands. */
const FLOOR_TILES = /^(slab|step|crack|moss|chips)-/;

/** The color the Abyss leaves on everything, and how much of it. */
const ABYSS = { color: "#2c0f4a", walls: 0.34, floor: 0.42 } as const;

/** The crystal of the Abyss, which burns red where the one of the strata is cold. */
const ABYSS_CRYSTAL: Palette = { 1: "#fff0f6", 2: "#ff6ea8", 3: "#b8245c" };

/** Darkens colors toward the Abyss, leaving clear ones as they are. */
function sink(palette: Palette, share: number): Palette {
	return Object.fromEntries(
		Object.entries(palette).map(([key, paint]) => [key, mixPaint(paint, ABYSS.color, share)]),
	);
}

/**
 * Draws a stratum of the Abyss: the walls of one stratum around the floor of another, with the terrain
 * of both, under a violet dark and with red crystal.
 */
export function createAbyss(walls: StratumId, floor: StratumId): WholeStratum {
	let [around, under] = [DRAWN[walls](), DRAWN[floor]()];
	let pick = (tiles: TileSet, isFloor: boolean): TileSet =>
		Object.fromEntries(
			Object.entries(tiles).filter(([name]) => FLOOR_TILES.test(name) === isFloor),
		);
	let wallPalette = { ...sink(around.palette, ABYSS.walls), ...ABYSS_CRYSTAL };
	let floorPalette = sink(under.palette, ABYSS.floor);
	let mixed: Kit = joinKits(
		{ tiles: pick(around.tiles, false), palette: wallPalette },
		{ tiles: pick(under.tiles, true), palette: floorPalette },
	);
	let vein: Glow = { ...around.light.vein, tint: "#ff4c90", pace: 0.09 };
	let terrains = [...new Set([...STRATUM_TERRAINS[walls], ...STRATUM_TERRAINS[floor]])];
	return complete(
		{
			...mixed,
			light: {
				night: { color: "#0c0416", strength: 0.96 },
				vein,
				floor: around.light.floor ?? under.light.floor,
			},
		},
		walls,
		terrains,
	);
}

export { DOOR_FRAMES, DOOR_PLACES, layDoor, SEAL_FRAMES } from "./doors";
export { SLITS, SPIKES } from "./hazards";
export { createRefuge, layCity, laySafeZone, REFUGE_SIZES } from "./refuge";
export type { CityPlan, RefugeLayout, SafeSpots } from "./refuge";
export { ABYSS_DOOR, beatOf } from "./story";
export { STRATUM_IDS } from "./stratum";
export type { Glow, Stratum, StratumId, StratumLight } from "./stratum";
export { layTerrain, TERRAIN_FRAMES, TERRAINS } from "./terrain";
export type { TerrainEffect, TerrainId, TerrainLayout } from "./terrain";
