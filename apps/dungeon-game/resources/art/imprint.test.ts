/**
 * Checks that writing a drawing straight into numbers leaves the very pixels that painting it square by
 * square on a canvas does, for every kind of drawing and for colors that let through.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Canvas } from "@sdxc/raster";
import { unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

import { DEFAULT_LOOK } from "~/app/services/game/look";
import { flatten, writtenOf } from "~/app/test/pixel-art";

import type { Drawing } from "./item";
import type { Pixels } from "./sprite";

import { SHIELDS } from "./gear";
import { GOD_STATUES } from "./gods";
import { fightFrames, heroFrames, heroPalette } from "./hero";
import { imprint, paintGrid } from "./imprint";
import { paintSheet } from "./room";
import { stamp, toPixels } from "./sprite";
import { EFFECTS } from "./studio/effects";
import { DUNGEON_PALETTES, DUNGEON_TILES } from "./tiles";
import { rowsIn } from "./tileset";
import { TOWN_PALETTE } from "./town/palette";
import { TOWN_TILES } from "./town/tiles";

/** The same drawing, painted square by square. */
async function painted({ grid, palette }: Pick<Drawing, "grid" | "palette">): Promise<Pixels> {
	let canvas = new Canvas(grid[0]!.length, grid.length);
	stamp(canvas, grid, palette);
	return unwrap(await toPixels(canvas));
}

/** Whether two pictures are the same to the last byte. */
function isSame(one: Pixels, other: Pixels): boolean {
	let isSized = one.width === other.width && one.height === other.height;
	return isSized && one.data.every((part, index) => part === other.data[index]);
}

/** Every pose of a new character. */
function figures(): Drawing[] {
	let outfit = { head: null, body: "leather", feet: null } as const;
	let poses = { ...heroFrames(DEFAULT_LOOK, outfit), ...fightFrames(DEFAULT_LOOK, outfit) };
	let palette = heroPalette(DEFAULT_LOOK, outfit);
	return Object.values(poses).flatMap((views) =>
		Object.values(views).flatMap((grids) => grids.map((grid) => ({ grid, palette }))),
	);
}

test.each<[string, Drawing[]]>([
	["the character", figures()],
	["the statues", Object.values(GOD_STATUES).map(writtenOf)],
	["the shields", Object.values(SHIELDS).map((bitmap) => writtenOf({ bitmap }))],
	["the effects", [...EFFECTS.values()].map(({ draw, frames }) => flatten(draw(frames >> 1)))],
])(
	"%s come out as on a canvas",
	async (_, drawings) => {
		expect(drawings.length).toBeGreaterThan(0);
		for (let drawing of drawings) {
			expect(isSame(paintGrid(drawing), await painted(drawing))).toBe(true);
		}
	},
	30_000,
);

test.each([
	["the dungeon", DUNGEON_TILES, DUNGEON_PALETTES[0]!],
	["the town", TOWN_TILES, TOWN_PALETTE],
])("the tiles of %s come out as on a canvas, each in its place", async (_, tiles, palette) => {
	let { names, pixels } = paintSheet(tiles);
	let grids = Object.values(tiles).map((tile) => rowsIn(tile, palette));
	let cell = grids[0]!.length;
	let canvas = new Canvas(pixels.width, pixels.height);
	let columns = pixels.width / cell;
	for (let [index, grid] of grids.entries()) {
		stamp(canvas, grid, palette, (index % columns) * cell, Math.floor(index / columns) * cell);
	}
	expect(names).toEqual(Object.keys(tiles));
	expect(isSame(pixels, unwrap(await toPixels(canvas)))).toBe(true);
});

test("a key without a color leaves what another drawing left there", () => {
	let palette = { a: "#102030", b: "#ff800080" };
	let pixels = imprint({ width: 3, height: 1 }, [
		{ grid: ["aa"], palette, x: 0, y: 0 },
		{ grid: [".b"], palette, x: 0, y: 0 },
	]);
	expect([...pixels.data]).toEqual([16, 32, 48, 255, 255, 128, 0, 128, 0, 0, 0, 0]);
});
