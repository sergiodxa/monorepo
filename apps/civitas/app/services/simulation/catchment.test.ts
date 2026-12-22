/**
 * Tests for the districts service demand starts from: every district with homes once anyone is
 * housed, empty ones included, so the pairs priced from them survive families moving in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Building } from "./types";
import type { World } from "./world";

import { homeDistricts } from "./catchment";
import { districtOf } from "./zones";

/** An operating, served building of `type` at `x`, `y` housing `residents`. */
function place(world: World, type: string, x: number, y: number, residents = 0): Building {
	let building: Building = {
		id: world.nextId("b"),
		type,
		x,
		y,
		width: 1,
		height: 1,
		owner: world.data.city.businesses,
		status: "operating",
		network: 0,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents,
		workers: 0,
	};
	world.addBuilding(building);
	return building;
}

describe("home districts", () => {
	test("list every district with homes, empty ones carrying no residents", () => {
		let world = createSmallWorld({}).world;
		let lived = place(world, "house", 2, 2, 10);
		let empty = place(world, "house", 60, 40);

		let districts = homeDistricts(world);

		expect(districtOf(world, lived)).not.toBe(districtOf(world, empty));
		expect(districts.get(districtOf(world, lived))).toBe(10);
		expect(districts.get(districtOf(world, empty))).toBe(0);
	});

	test("stay the same districts when a family moves into an empty home", () => {
		let world = createSmallWorld({}).world;
		place(world, "house", 2, 2, 10);
		let empty = place(world, "house", 60, 40);
		let before = [...homeDistricts(world).keys()];

		empty.residents = 4;

		expect([...homeDistricts(world).keys()]).toEqual(before);
	});

	test("are none while nobody is housed, so every site is in reach", () => {
		let world = createSmallWorld({}).world;
		place(world, "house", 60, 40);

		expect(homeDistricts(world).size).toBe(0);
	});
});
