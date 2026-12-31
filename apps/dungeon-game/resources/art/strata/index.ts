/**
 * Every stratum of the dungeon, whole: its walls and floor, what covers it, its traps, its doors and
 * the pieces of its boss's room, all on one tilesheet. The Abyss takes any of them, or a style of theirs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { NewStyleId } from "~/app/services/game/world/types";

import type { Palette } from "../sprite";

import { readerOf } from "../bitmap";
import { drawOddities } from "../oddities/index";
import { STYLE_LOOKS } from "../styles/looks";
import { DUNGEON } from "../tiles/dungeon";
import { DUNGEON_PALETTES } from "../tiles/palettes";
import { join, repaint, wear } from "../tileset";

import type { DoorLook } from "./doors";
import type { Swatches } from "./grounds/index";
import type { Glow, Stratum, StratumId } from "./stratum";
import type { TerrainId } from "./terrain";
import type { Ways } from "./ways";

import { CRYSTAL_TILES } from "./crystal";
import { doorOf, drawDoors, drawFrames } from "./doors";
import { dyeFloor } from "./dye";
import { createForest } from "./forest";
import { createForge } from "./forge";
import { createFrozen } from "./frozen";
import { drawGrounds } from "./grounds/index";
import { drawHazards } from "./hazards";
import { mixPaint } from "./kit";
import { drawRemains } from "./remains";
import { drawBreaking } from "./rubble";
import { createRuins } from "./ruins";
import { drawSeals } from "./seal";
import { STORY_TILES } from "./story";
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
	let palette = DUNGEON_PALETTES[colors % DUNGEON_PALETTES.length]!;
	return {
		tiles: wear(DUNGEON, palette),
		palette,
		light: {
			night: { color: "#1a1733", strength: 0.95 },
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

/** What a place is drawn as. */
interface Dress {
	/** The style of its stratum it has, when that one has a look of its own. */
	style?: NewStyleId | null;
	/** Which of their sets of colors the caves have. */
	colors?: number;
	/** Whether its floor has the color of its style, as everywhere but in the places with a light of their own. */
	isDyed?: boolean;
}

/** A stratum with the other grounds of its style, or without any when it has none. */
interface GroundedStratum extends Stratum {
	grounds: Swatches | null;
}

/** Draws the walls and the floor of a stratum or of one of its styles. */
function drawPlace(
	id: StratumId,
	{ colors = 0, isBelow = false, isDyed = true, style = null }: Dress & { isBelow?: boolean },
): GroundedStratum {
	let look = style === null ? null : STYLE_LOOKS[style];
	let drawn = look?.draw() ?? DRAWN[id](colors);
	if (!isDyed) return { ...drawn, grounds: null };
	let kit = dyeFloor(drawn, style ?? id, { isBelow });
	return {
		palette: kit.palette,
		tiles: kit.tiles,
		light: drawn.light,
		grounds: drawGrounds(style ?? id, kit.floor, { isBelow }),
	};
}

/** A stratum with everything its rooms can hold. */
export interface WholeStratum extends GroundedStratum {
	terrains: ReadonlyArray<TerrainId>;
	ways: Ways;
}

/** Adds terrain, traps, doors and broken pillars to some walls and a floor. */
function complete(
	{ light, palette, tiles, grounds }: GroundedStratum,
	door: DoorLook,
	terrains: ReadonlyArray<TerrainId>,
): WholeStratum {
	let whole = join(
		tiles,
		drawBreaking({ palette, tiles }),
		drawFrames({ palette, tiles }),
		...terrains.map(drawTerrain),
		drawHazards(palette),
		drawDoors(door),
		drawSeals(),
		STORY_TILES,
		CRYSTAL_TILES,
		drawRemains(),
		drawOddities(),
	);
	return { tiles: whole, palette, grounds, light, terrains, ways: drawWays(palette) };
}

/**
 * Draws a stratum, or one of its styles. It takes a while, so a floor asks for it once and keeps it. The caves
 * come in as many sets of colors as their floors have.
 */
export function createStratum(
	id: StratumId,
	colors = 0,
	style: NewStyleId | null = null,
	isDyed = true,
): WholeStratum {
	let look = style === null ? null : STYLE_LOOKS[style];
	return complete(
		drawPlace(id, { colors, isDyed, style }),
		look?.door ?? doorOf(id),
		STRATUM_TERRAINS[id],
	);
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

/** The color the crystal of a tile takes in the Abyss, by the names it has in a bitmap; none for tiles without crystal. */
function redden(colors: Palette): Palette {
	let { default: red } = readerOf(ABYSS_CRYSTAL).palettes;
	return Object.fromEntries(Object.entries(red).filter(([name]) => name in colors));
}

/** Darkens the other grounds of a style as much as its floor. */
function sinkGrounds({ others: [one, other], path }: Swatches): Swatches {
	let dark = (swatch: Bitmap) => swatch.recolor(sink(swatch.colors, ABYSS.floor));
	return { others: [dark(one), dark(other)], path: dark(path) };
}

/** What the Abyss is dressed in on some floors: a stratum as it always looked, or a style. */
export interface AbyssDress {
	stratum: StratumId;
	style: NewStyleId | null;
	/** Whether its floor has the color of its style. */
	isDyed?: boolean;
}

/**
 * Draws a stratum of the Abyss: the walls and the floor of the style it wears, with the terrain of its two rules,
 * under a violet dark and with red crystal.
 */
export function createAbyss(
	rules: readonly [StratumId, StratumId],
	{ isDyed = true, stratum, style }: AbyssDress,
): WholeStratum {
	let look = style === null ? null : STYLE_LOOKS[style];
	let { grounds, light, palette, tiles } = drawPlace(stratum, { isBelow: true, isDyed, style });
	let pick = (isFloor: boolean) =>
		Object.entries(tiles).filter(([name]) => FLOOR_TILES.test(name) === isFloor);
	let dark: Palette = { ...sink(palette, ABYSS.walls), ...ABYSS_CRYSTAL };
	let vein: Glow = { ...light.vein, tint: "#ff4c90", pace: 0.09 };
	let terrains = [...new Set(rules.flatMap((id) => STRATUM_TERRAINS[id]))];
	let floor = rules.map((id) => DRAWN[id]().light.floor).find((glow) => glow !== null);
	return complete(
		{
			tiles: join(
				repaint(pick(false), (colors) => ({ ...sink(colors, ABYSS.walls), ...redden(colors) })),
				repaint(pick(true), (colors) => sink(colors, ABYSS.floor)),
			),
			palette: dark,
			grounds: grounds === null ? null : sinkGrounds(grounds),
			light: {
				night: { color: "#251038", strength: 0.96 },
				vein,
				floor: floor ?? light.floor,
			},
		},
		look?.door ?? doorOf(stratum),
		terrains,
	);
}

export { DOOR_FRAMES, DOOR_PLACES, layDoor, layFrame } from "./doors";
export { SEAL_FRAMES } from "./seal";
export { SLITS, SPIKES } from "./hazards";
export { createRefuge, layCity, layHall, laySafeZone, laySanctuary, REFUGE_SIZES } from "./refuge";
export type { CityPlan, RefugeLayout } from "./refuge";
export { ABYSS_DOOR } from "./story";
export { STRATUM_IDS } from "./stratum";
export type { Glow, Stratum, StratumId, StratumLight } from "./stratum";
export { layTerrain, TERRAIN_FRAMES, TERRAINS } from "./terrain";
export type { TerrainEffect, TerrainId, TerrainLayout } from "./terrain";
