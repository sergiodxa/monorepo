/**
 * The lair of Tiamat as a stratum of its own, with its light, and what its room adds to the walls and the floor any
 * room has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LAIR_SIZE } from "~/app/services/game/tiamat/balance";

import type { Layout } from "../layout";
import type { WholeStratum } from "../strata/index";
import type { StratumLight } from "../strata/stratum";
import type { TownLight } from "../town/lights";

import { drawWays } from "../strata/ways";
import { DUNGEON_PALETTES } from "../tiles/palettes";
import { familyOf, join } from "../tileset";

import { LAIR_PALETTE } from "./lair-palette";
import { NEST_LIGHTS } from "./nests";
import { drawLairTiles } from "./stone";

/** The light of the lair: a violet dark, and the glow of its salt. */
const LIGHT: StratumLight = {
	night: { color: "#0a0418", strength: 1 },
	vein: {
		reach: [
			[24, 1],
			[38, 0.4],
		],
		tint: "#a878ff",
		rings: [
			[9, 0.24],
			[30, 0.07],
		],
		pace: 0.1,
	},
	floor: null,
};

/** The first and the last column of the pillars; the rest of what stands are crystals. */
const PILLARS = [4, 5, 34, 35] as const;

/** Draws everything the lair is built with. It has none of the ways between floors, which stay as the caves have them. */
export function createLair(): WholeStratum {
	return {
		tiles: join(familyOf(drawLairTiles(), LAIR_PALETTE)),
		palette: LAIR_PALETTE,
		light: LIGHT,
		grounds: null,
		terrains: [],
		ways: drawWays(DUNGEON_PALETTES[0]!),
	};
}

/** The tiles of the lair as they are drawn, with the way in open in the near wall. */
export function openWay(tiles: ReadonlyArray<string>): string[] {
	let [first, last] = LAIR_SIZE.way;
	return tiles.map((row, index) =>
		index === tiles.length - 1 ? `${row.slice(0, first)}..${row.slice(last + 1)}` : row,
	);
}

/** What stands in the lair, with a crystal in the place of every pillar that is not one. */
export function growCrystals(pillars: Layout["pillars"]): Layout["pillars"] {
	let middle = LAIR_SIZE.columns / 2;
	return pillars.map(({ tile, x, y }) => {
		let column = x / 16;
		if (PILLARS.some((one) => one === column)) return { tile, x, y };
		return {
			tile: tile.replace("pillar", column < middle ? "crystal-left" : "crystal-right"),
			x,
			y,
		};
	});
}

/** The light of each nest, which burns as long as the lair. */
export const LAIR_LIGHTS: ReadonlyArray<TownLight> = NEST_LIGHTS.map(({ x, y }) => ({
	kind: "window",
	x,
	y,
	turn: null,
}));
