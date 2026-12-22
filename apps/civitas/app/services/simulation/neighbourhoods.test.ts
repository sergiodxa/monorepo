/**
 * Neighbourhood tests: water and main roads divide the land, a name founded where people live
 * stays put as streets and blocks fill in, merged names come back when the road returns, and the
 * player's rename sticks; and each name's label sits on its own buildings, holding still as
 * the city grows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Point } from "./geometry";
import type { NeighbourhoodFeature } from "./neighbourhood-names";
import type { World } from "./world";

import { ROAD, TERRAIN } from "./catalog";
import { executeCommand } from "./commands";
import { TileLayer } from "./layer";
import { drawNeighbourhoodName, RESERVED_NAMES } from "./neighbourhood-names";
import {
	neighbourhoodAt,
	neighbourhoodLabels,
	neighbourhoods,
	NEIGHBOURHOOD_MIN_RESIDENTS,
	updateNeighbourhoods,
} from "./neighbourhoods";
import { World as WorldClass } from "./world";

/**
 * A world of bare grass with no roads, buildings or names, 90 tiles square unless told: small
 * enough that land between main roads is never cut into blocks.
 */
function bareWorld(width = 90, height = 90): World {
	let sim = createSmallWorld({ width, height });
	let { world } = sim;
	world.layers.terrain = new TileLayer(width, height, TERRAIN.grass);
	world.layers.transport = new TileLayer(width, height, ROAD.none);
	world.setTile("terrain", { x: 0, y: 0 }, TERRAIN.grass);
	world.setRoads([{ x: 0, y: 0 }], ROAD.street);
	world.setRoads([{ x: 0, y: 0 }], ROAD.none);
	for (let id of Object.keys(world.data.buildings)) delete world.data.buildings[id];
	world.data.neighbourhoods = [];
	return world;
}

/** Tiles of a vertical line at `x` from `y0` to `y1`, inclusive. */
function column(x: number, y0: number, y1: number): Point[] {
	return Array.from({ length: y1 - y0 + 1 }, (_, index) => ({ x, y: y0 + index }));
}

/** A home of `residents` at `point`, two tiles square. */
function home(world: World, id: string, point: Point, residents: number) {
	world.addBuilding({
		id,
		type: "apartments",
		x: point.x,
		y: point.y,
		width: 2,
		height: 2,
		owner: "government",
		status: "operating",
		network: null,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents,
		workers: 0,
	});
}

/** The name a tile answers, or null. */
function nameAt(world: World, point: Point): string | null {
	return neighbourhoodAt(world, point)?.name ?? null;
}

const CROWD = NEIGHBOURHOOD_MIN_RESIDENTS;

/** Names drawn from the water and highway patterns. */
const PLACE_LED_NAME =
	/^(Ribera|Bajo|Costanera|Rincón|Empalme|Cruce|Kilómetro|Paso) |^(Los Juncos|Las Toscas|El Remanso|Los Camalotes|La Posta|El Mojón|La Tranquera)$/;

/** Every feature a place-led name can follow, and none. */
const FEATURES: ReadonlyArray<NeighbourhoodFeature | null> = ["water", "highway", null];

describe("neighbourhoods", () => {
	test("a river and an avenue divide the land, and each side where people live gets a name", () => {
		let world = bareWorld();
		for (let point of column(30, 0, 89)) world.setTile("terrain", point, TERRAIN.water);
		world.setRoads(column(60, 0, 89), ROAD.avenue);
		home(world, "west", { x: 20, y: 40 }, CROWD);
		home(world, "middle", { x: 45, y: 40 }, CROWD);
		home(world, "east", { x: 75, y: 40 }, CROWD);

		updateNeighbourhoods(world);

		let names = [nameAt(world, { x: 10, y: 80 }), nameAt(world, { x: 45, y: 80 })];
		names.push(nameAt(world, { x: 80, y: 80 }));
		expect(new Set(names).size).toBe(3);
		expect(names.every((name) => name !== null)).toBe(true);
		expect(nameAt(world, { x: 30, y: 50 })).toBeNull();
		expect(world.data.neighbourhoods[0]?.feature).toBe("water");
		expect(world.data.neighbourhoods[0]?.anchor).toEqual({ x: 21, y: 41 });
	});

	test("the city's first name is a warm one, even by the water", () => {
		for (let seed of ["a", "b", "c", "d", "e", "f", "g", "h"]) {
			let world = bareWorld();
			world.data.config.seed = seed;
			for (let point of column(30, 0, 89)) world.setTile("terrain", point, TERRAIN.water);
			home(world, "first", { x: 10, y: 40 }, CROWD);

			updateNeighbourhoods(world);

			let [first] = world.data.neighbourhoods;
			expect(first?.feature).toBe("water");
			expect(first?.name).not.toMatch(PLACE_LED_NAME);
		}
	});

	test("too few people found no neighbourhood", () => {
		let world = bareWorld();
		home(world, "few", { x: 20, y: 40 }, CROWD - 1);

		updateNeighbourhoods(world);

		expect(world.data.neighbourhoods).toEqual([]);
		expect(nameAt(world, { x: 20, y: 40 })).toBeNull();
	});

	test("streets and new blocks leave a name where it was", () => {
		let world = bareWorld();
		world.setRoads(column(80, 0, 89), ROAD.avenue);
		home(world, "first", { x: 40, y: 60 }, CROWD);
		updateNeighbourhoods(world);
		let before = structuredClone(world.data.neighbourhoods);

		world.setRoads(column(30, 0, 89), ROAD.street);
		home(world, "second", { x: 10, y: 10 }, CROWD * 3);
		updateNeighbourhoods(world);

		expect(world.data.neighbourhoods).toEqual(before);
		expect(nameAt(world, { x: 10, y: 10 })).toBe(before[0]?.name);
	});

	test("land without main roads is cut into blocks, each named as people arrive", () => {
		let world = bareWorld(200, 160);
		home(world, "near", { x: 10, y: 10 }, CROWD);
		home(world, "far", { x: 150, y: 120 }, CROWD);

		updateNeighbourhoods(world);

		expect(world.data.neighbourhoods).toHaveLength(2);
		expect(nameAt(world, { x: 12, y: 12 })).not.toBe(nameAt(world, { x: 150, y: 120 }));
	});

	test("a sliver between an avenue and the edge belongs to the land across the avenue", () => {
		let world = bareWorld();
		world.setRoads(column(87, 0, 89), ROAD.avenue);
		home(world, "inland", { x: 60, y: 60 }, CROWD);

		updateNeighbourhoods(world);

		expect(nameAt(world, { x: 89, y: 60 })).toBe(nameAt(world, { x: 60, y: 60 }));
		expect(nameAt(world, { x: 87, y: 60 })).toBe(nameAt(world, { x: 60, y: 60 }));
	});

	test("an emptied neighbourhood keeps its name, with no label to draw", () => {
		let world = bareWorld();
		home(world, "only", { x: 20, y: 40 }, CROWD);
		updateNeighbourhoods(world);
		let name = world.data.neighbourhoods[0]?.name;

		world.removeBuilding("only");
		updateNeighbourhoods(world);

		expect(neighbourhoods(world)).toEqual([
			expect.objectContaining({ residents: 0, workers: 0, label: null }),
		]);
		expect(nameAt(world, { x: 20, y: 40 })).toBe(name);
	});

	test("removing the avenue between two names merges them, and laying it again parts them", () => {
		let world = bareWorld();
		world.setRoads(column(45, 0, 89), ROAD.avenue);
		home(world, "west", { x: 20, y: 40 }, CROWD);
		home(world, "east", { x: 70, y: 40 }, CROWD);
		updateNeighbourhoods(world);
		let [older, newer] = world.data.neighbourhoods;

		world.setRoads(column(45, 0, 89), ROAD.none);
		world.changes.flush();
		updateNeighbourhoods(world);

		expect(newer?.mergedInto).toBe(older?.id);
		expect(nameAt(world, { x: 70, y: 40 })).toBe(older?.name);
		expect(world.changes.flush()).toContainEqual(
			expect.objectContaining({ type: "neighbourhood", event: "merged" }),
		);

		world.setRoads(column(45, 0, 89), ROAD.avenue);
		updateNeighbourhoods(world);

		expect(newer?.mergedInto).toBeUndefined();
		expect(nameAt(world, { x: 70, y: 40 })).toBe(newer?.name);
	});

	test("an L-shaped neighbourhood's label sits on one of its own buildings", () => {
		let world = bareWorld();
		world.setRoads(column(45, 0, 89), ROAD.avenue);
		home(world, "top", { x: 4, y: 4 }, CROWD);
		home(world, "bottom", { x: 4, y: 80 }, CROWD);
		home(world, "corner", { x: 38, y: 80 }, CROWD);
		updateNeighbourhoods(world);

		let label = Object.values(neighbourhoodLabels(world))[0];
		expect([
			{ x: 5, y: 5 },
			{ x: 5, y: 81 },
			{ x: 39, y: 81 },
		]).toContainEqual(label);
	});

	test("labels are reported when they move, and growth nearby leaves them still", () => {
		let world = bareWorld();
		home(world, "first", { x: 20, y: 40 }, CROWD);
		world.changes.flush();
		updateNeighbourhoods(world);
		let [id] = world.data.neighbourhoods.map((entry) => entry.id);
		expect(world.changes.flush()).toContainEqual({
			type: "neighbourhood-labels",
			labels: { [id ?? ""]: { x: 21, y: 41 } },
		});

		home(world, "next door", { x: 23, y: 40 }, 10);
		world.changes.flush();
		updateNeighbourhoods(world);
		expect(world.changes.flush()).toEqual([]);
		expect(neighbourhoodLabels(world)).toEqual({ [id ?? ""]: { x: 21, y: 41 } });

		home(world, "far", { x: 80, y: 80 }, CROWD * 4);
		home(world, "farther", { x: 84, y: 84 }, CROWD * 4);
		updateNeighbourhoods(world);
		expect(world.changes.flush()).toContainEqual(
			expect.objectContaining({ type: "neighbourhood-labels" }),
		);
	});

	test("a founding is reported as a change the page can announce", () => {
		let world = bareWorld();
		home(world, "home", { x: 20, y: 40 }, CROWD);
		world.changes.flush();

		updateNeighbourhoods(world);

		expect(world.changes.flush()).toContainEqual({
			type: "neighbourhood",
			event: "founded",
			neighbourhood: world.data.neighbourhoods[0],
		});
	});

	test("a restored save answers every tile the same", () => {
		let world = bareWorld();
		world.setRoads(column(45, 0, 89), ROAD.avenue);
		home(world, "west", { x: 20, y: 40 }, CROWD);
		home(world, "east", { x: 70, y: 40 }, CROWD);
		updateNeighbourhoods(world);

		let restored = WorldClass.fromJSON(world.toJSON());

		for (let point of [
			{ x: 5, y: 5 },
			{ x: 45, y: 45 },
			{ x: 80, y: 80 },
		]) {
			expect(nameAt(restored, point)).toBe(nameAt(world, point));
		}
	});
});

describe("drawNeighbourhoodName", () => {
	test("names are unique and never a barrio of Buenos Aires", () => {
		let world = bareWorld();
		let taken = new Set<string>();
		for (let draw = 0; draw < 300; draw++) {
			let feature = FEATURES[draw % FEATURES.length] ?? null;
			let name = drawNeighbourhoodName(world.random("names"), feature, taken);
			expect(taken.has(name.toLocaleLowerCase("es"))).toBe(false);
			expect(RESERVED_NAMES.has(name)).toBe(false);
			taken.add(name.toLocaleLowerCase("es"));
		}
	});
});

describe("rename-neighbourhood", () => {
	/** A world with two named neighbourhoods and the government that may rename them. */
	function twoNames() {
		let world = bareWorld();
		world.setRoads(column(45, 0, 89), ROAD.avenue);
		home(world, "west", { x: 20, y: 40 }, CROWD);
		home(world, "east", { x: 70, y: 40 }, CROWD);
		updateNeighbourhoods(world);
		let planner = Object.values(world.data.governments).find((government) =>
			government.powers.includes("urban-planning"),
		);
		if (planner === undefined) throw new Error("No government plans the city");
		return { world, actor: planner.id };
	}

	test("the player's name sticks and is reported", () => {
		let { world, actor } = twoNames();
		let id = world.data.neighbourhoods[0]?.id ?? "";

		let renamed = executeCommand(world, {
			type: "rename-neighbourhood",
			actor,
			neighbourhood: id,
			name: "  Villa Esperanza ",
		});

		expect(isFailure(renamed)).toBe(false);
		expect(world.data.neighbourhoods[0]).toMatchObject({
			name: "Villa Esperanza",
			namedBy: "player",
		});
		expect(world.changes.flush()).toContainEqual(
			expect.objectContaining({ type: "neighbourhood", event: "renamed" }),
		);
	});

	test("a taken, empty or unknown name is refused", () => {
		let { world, actor } = twoNames();
		let [first, second] = world.data.neighbourhoods;
		let attempt = (neighbourhood: string, name: string) =>
			executeCommand(world, { type: "rename-neighbourhood", actor, neighbourhood, name });

		expect(attempt(first?.id ?? "", (second?.name ?? "").toUpperCase())).toMatchObject({
			error: { code: "invalid-name" },
		});
		expect(attempt(first?.id ?? "", "   ")).toMatchObject({ error: { code: "invalid-name" } });
		expect(attempt("nb-0", "Villa Nueva")).toMatchObject({
			error: { code: "unknown-neighbourhood" },
		});
	});
});
