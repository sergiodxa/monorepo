/**
 * Tests for the estuary water plants: they stand only on the coast, draw what they are built for
 * whatever the river does, and the waterworks grow from a first half that keeps working while the
 * second is built. One trunk main carries a large plant's output.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Command, RejectionCode } from "./commands";
import type { Simulation } from "./engine";
import type { Rect } from "./geometry";
import type { WorldStateV47 } from "./types";

import { DAY } from "./calendar";
import { BUILDING_TYPES, TERRAIN } from "./catalog";
import { rectTiles } from "./geometry";
import { toCentavos } from "./money";
import { NETWORKS } from "./utility-networks";
import { waterSources } from "./water-sources";
import { World } from "./world";

/** The waterworks' site, clear of the highway, with the sea along its east side. */
const SITE: Rect = { x: 20, y: 2, width: 30, height: 30 };

/** The strip of sea beside `SITE`. */
const SEA: Rect = { x: 50, y: 2, width: 6, height: 30 };

/** A world wide enough for the waterworks, its government funded, with a clear coastal site. */
function coastalWorld(): Simulation {
	let sim = createSmallWorld({ width: 64, height: 48 });
	for (let tile of rectTiles(SITE)) {
		sim.world.setTile("terrain", tile, TERRAIN.grass);
		sim.world.setTile("elevation", tile, 2);
		sim.world.setTile("vegetation", tile, 0);
	}
	for (let tile of rectTiles(SEA)) {
		sim.world.setTile("terrain", tile, TERRAIN.water);
		sim.world.setTile("elevation", tile, 0);
	}
	let account = sim.world.data.governments[sim.player]?.account ?? "";
	sim.world.transfer(sim.world.data.city.external, account, toCentavos(1_000_000_000), "grant");
	return sim;
}

/** A command placing `building` with its corner at `x`,`y` for the player. */
function place(sim: Simulation, building: string, x: number, y: number): Command {
	return { type: "place-building", actor: sim.player, building, x, y };
}

/** The rejection code a preview of `command` gives, or null when it would be accepted. */
function rejection(sim: Simulation, command: Command): RejectionCode | null {
	let result = sim.preview(command);
	return isFailure(result) ? result.error.code : null;
}

/** The only building of `type` in the world. */
function only(sim: Simulation, type: string) {
	let found = sim.world.buildings().find((building) => building.type === type);
	if (found === undefined) throw new Error(`no ${type} in the world`);
	return found;
}

describe("estuary plants", () => {
	test("stand only on the coast", () => {
		let sim = coastalWorld();

		expect(rejection(sim, place(sim, "estuaryPlantStarter", 20, 2))).toBe("needs-coast");
		expect(rejection(sim, place(sim, "estuaryPlantStarter", 46, 2))).toBeNull();
	});

	test("draw their whole output in a month the river runs dry", () => {
		let sim = coastalWorld();
		expect(isSuccess(sim.execute(place(sim, "estuaryPlantSmall", 44, 2)))).toBe(true);
		let plant = only(sim, "estuaryPlantSmall");
		plant.status = "operating";
		sim.world.data.river = { flow: 0, allowance: 0 };

		expect(waterSources(sim.world).factor(plant).share).toBe(1);
	});

	test("the full waterworks are built only by expanding their first half", () => {
		let sim = coastalWorld();

		expect(rejection(sim, place(sim, "estuaryWorks", 20, 2))).toBe("grown-not-placed");
		expect(rejection(sim, place(sim, "estuaryWorksFirstStage", 20, 2))).toBeNull();
	});

	test("the first half keeps supplying while the second is built, then the works double", () => {
		let sim = coastalWorld();
		expect(isSuccess(sim.execute(place(sim, "estuaryWorksFirstStage", 20, 2)))).toBe(true);
		let works = only(sim, "estuaryWorksFirstStage");
		sim.advanceTo((works.completesAt ?? 0) + DAY);
		expect(works.status).toBe("operating");
		let expanded = sim.execute({
			type: "upgrade-building",
			actor: sim.player,
			building: works.id,
			to: "estuaryWorks",
		});

		expect(isSuccess(expanded)).toBe(true);
		expect(works).toMatchObject({ type: "estuaryWorksFirstStage", status: "operating" });
		expect(works.expanding).toBe("estuaryWorks");
		let again = sim.preview({
			type: "upgrade-building",
			actor: sim.player,
			building: works.id,
			to: "estuaryWorks",
		});
		expect(isFailure(again) && again.error.code).toBe("not-an-upgrade");
		sim.advanceTo((works.completesAt ?? 0) + DAY);
		expect(works).toMatchObject({ type: "estuaryWorks", status: "operating" });
		expect(works.expanding).toBeUndefined();
	});

	test("a game saved before the plants gets them to build", () => {
		let sim = createSmallWorld();
		let state = sim.world.toJSON();
		let buildings = { ...state.content.buildings };
		delete buildings.estuaryPlantStarter;
		delete buildings.estuaryWorks;
		let old: WorldStateV47 = {
			...state,
			version: 47,
			content: { ...state.content, buildings },
		};
		let migrated = World.fromJSON(old);

		expect(migrated.content.buildings.estuaryPlantStarter).toEqual(
			BUILDING_TYPES.estuaryPlantStarter,
		);
		expect(migrated.content.buildings.estuaryWorks).toEqual(BUILDING_TYPES.estuaryWorks);
	});
});

describe("mains for the plants", () => {
	test("one trunk main carries a large plant's whole output", () => {
		let water = NETWORKS.find((network) => network.id === "water");
		let trunk = water?.designs.find((design) => design.id === "trunk-main")?.capacity ?? 0;

		expect(trunk).toBeGreaterThanOrEqual(
			BUILDING_TYPES.estuaryPlantLarge?.capabilities.waterProduction ?? Infinity,
		);
	});
});
