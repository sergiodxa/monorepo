/**
 * The drawings of the enormous things: each fits its box, has a color for every key, and is laid only over the walls or
 * the ice of its room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { EnormousId } from "~/app/services/game/world/enormous";
import type { RoomWorld, Stratum } from "~/app/services/game/world/types";

import { ENORMOUS_OF, ENORMOUS_SIZES } from "~/app/services/game/world/enormous";

import { TILE } from "../sketch";
import { drawn } from "../tileset";

import { clearOf, ENORMOUS_DRAWINGS, layEnormous, withEnormous } from "./index";

/** Every one of them. */
const IDS = Object.keys(ENORMOUS_SIZES) as EnormousId[];

/** A room of three rows of wall over some floor with ice on it. */
const TILES = ["##########", "##########", "####..####", "#........#", "#........#"];

/** What a room needs for something of it to be laid. */
function worldWith(id: EnormousId, columns: number, rows: number): RoomWorld {
	let ground = ["", "", "", "..iiii....", "...ii....."];
	return { ground, enormous: { id, column: 0, row: 0, columns, rows } } as unknown as RoomWorld;
}

describe("the drawings of the enormous things", () => {
	test.each(IDS)("%s fits its box and has a color for every key", (id) => {
		let { draw, palette } = ENORMOUS_DRAWINGS[id];
		let sketch = draw();
		let { columns, rows } = ENORMOUS_SIZES[id];
		expect([sketch.width, sketch.height]).toEqual([columns * TILE, rows * TILE]);
		let keys = new Set(sketch.grid().join(""));
		keys.delete(".");
		expect([...keys].filter((key) => !Object.hasOwn(palette, key))).toEqual([]);
	});

	test.each(Object.keys(ENORMOUS_OF) as Stratum["id"][])("come with the tiles of %s", (stratum) => {
		let palette = { 1: "#ffffff" };
		let floor = drawn(["1"], palette);
		let kit = withEnormous({ tiles: { floor }, palette }, stratum);
		expect(kit.tiles["floor"]).toBe(floor);
		for (let id of ENORMOUS_OF[stratum]) {
			expect(Object.keys(kit.tiles).some((name) => name.startsWith(`enormous-${id}-`))).toBe(true);
		}
	});

	test("are laid over the wall and never over the floor", () => {
		let laid = layEnormous({ tiles: TILES, world: worldWith("root", 10, 3) });
		expect(laid).toHaveLength(28);
		expect(laid.every(({ x, y }) => TILES[y / 16]![x / 16] === "#")).toBe(true);
		expect(laid.at(-1)!.tile).toBe("enormous-root-1-2");
	});

	test("show under the ice only where there is ice", () => {
		let laid = layEnormous({ tiles: TILES, world: worldWith("sleeper", 10, 5) });
		expect(laid).toHaveLength(6);
	});

	test("take the place of what grows on the wall behind them", () => {
		let things = [
			{ x: 32, y: 16 },
			{ x: 32, y: 64 },
		];
		expect(clearOf(things, worldWith("root", 10, 3))).toEqual([{ x: 32, y: 64 }]);
	});
});
