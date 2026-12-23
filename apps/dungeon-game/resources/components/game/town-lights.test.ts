/**
 * Checks the lights of the town: each comes with the tile that gives it, lamps and windows wait for the
 * dusk while fire and crystals are always on, and every lit tile exists and comes on with its light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { layTown } from "./town-layout";
import { lightsOf, litOver } from "./town-lights";
import { TOWN_TILES } from "./town-tiles";

describe("the lights of the town", () => {
	let { ground, stands } = layTown(7);
	let tiles = [...ground, ...stands.flatMap((stand) => stand.tiles)];
	let lights = lightsOf(tiles);

	test("every kind of light is somewhere in the town", () => {
		let kinds = new Set(lights.map(({ kind }) => kind));
		for (let kind of ["lamp", "window", "stained", "forge", "brazier", "entrance", "crystal"]) {
			expect(kinds, kind).toContain(kind);
		}
	});

	test("a lamp waits for the dusk, and fire is always on", () => {
		for (let { kind, turn } of lights) {
			if (kind === "lamp" || kind === "window") expect(turn).not.toBeNull();
			if (kind === "brazier" || kind === "forge") expect(turn).toBeNull();
		}
	});

	test("the lamps come on at different moments", () => {
		let turns = lights.filter(({ kind }) => kind === "lamp").map(({ turn }) => turn);
		expect(new Set(turns).size).toBeGreaterThan(turns.length / 2);
	});

	test("every lit tile exists, and comes on together with a light", () => {
		let turns = new Set(lights.map(({ turn }) => turn));
		for (let { tiles: parts } of stands) {
			for (let { tile, turn } of litOver(parts)) {
				expect(TOWN_TILES, tile).toHaveProperty(tile);
				expect(turns, tile).toContain(turn);
			}
		}
	});
});
