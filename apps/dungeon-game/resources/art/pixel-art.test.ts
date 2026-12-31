/**
 * Checks that `@sdxc/pixel-art` draws the art of the game to the last byte, straight from the grids and
 * after a trip through JSON, so the drawings can move to it without a pixel changing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art";
import { expect, test } from "vitest";

import type { Flat } from "~/app/test/pixel-art";

import { DEFAULT_LOOK } from "~/app/services/game/look";
import { bitmapOf, expectTheSame, isSame, writtenOf } from "~/app/test/pixel-art";

import type { Palette } from "./sprite";
import type { Tiles } from "./tileset";

import { SHIELDS } from "./gear";
import { GOD_STATUES } from "./gods";
import { fightFrames, heroFrames, heroPalette } from "./hero";
import { imprint } from "./imprint";
import { PIECE_ICONS } from "./pieces/icons";
import { SET_ICONS } from "./pieces/sets";
import { DUNGEON_PALETTES, DUNGEON_TILES } from "./tiles";
import { rowsIn } from "./tileset";
import { TOWN_PALETTE } from "./town/palette";
import { TOWN_TILES } from "./town/tiles";

/** Every pose of a new character. */
function figures(): Flat[] {
	let outfit = { head: null, body: "leather", feet: null } as const;
	let poses = { ...heroFrames(DEFAULT_LOOK, outfit), ...fightFrames(DEFAULT_LOOK, outfit) };
	let palette = heroPalette(DEFAULT_LOOK, outfit);
	return Object.values(poses).flatMap((views) =>
		Object.values(views).flatMap((grids) => grids.map((grid) => ({ grid, palette }))),
	);
}

/** Some tiles as rows, with the colors of their palette. */
function flatten(tiles: Tiles, palette: Palette): Flat[] {
	return Object.values(tiles).map((tile) => ({ grid: rowsIn(tile, palette), palette }));
}

test.each<[string, () => Flat[]]>([
	["the character", figures],
	["the statues", () => Object.values(GOD_STATUES).map(writtenOf)],
	["the shields", () => Object.values(SHIELDS).map((bitmap) => writtenOf({ bitmap }))],
	["the pieces", () => Object.values(PIECE_ICONS).map(writtenOf)],
	["the sets", () => Object.values(SET_ICONS).map(writtenOf)],
	["the dungeon", () => flatten(DUNGEON_TILES, DUNGEON_PALETTES[0]!)],
	["the town", () => flatten(TOWN_TILES, TOWN_PALETTE)],
])("%s come out the same", (_, draw) => {
	expectTheSame(draw());
});

test("a sheet put together from bitmaps is the one the game paints", () => {
	let tiles = flatten(TOWN_TILES, TOWN_PALETTE);
	let side = tiles[0]!.grid.length;
	let pieces = tiles.map((tile, index) => ({
		...tile,
		x: (index % 16) * side,
		y: Math.floor(index / 16) * side,
	}));
	let size = { width: 16 * side, height: Math.ceil(tiles.length / 16) * side };
	let painted = imprint(size, pieces);
	let composed = Bitmap.compose(
		size,
		pieces.map(({ x, y, ...drawing }) => ({ bitmap: bitmapOf(drawing), x, y })),
	);
	expect(isSame(composed, painted)).toBe(true);
});
