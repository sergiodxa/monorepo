/**
 * Specifies regional supply: the city asks the government above it for bulk water, a reception
 * station delivers it only while that agreement is in force, a drought cuts it, each month's
 * delivery is billed at the agreed price, and the station's trunk main is priced by its length.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Command } from "./commands";
import type { Building, WorldStateV57 } from "./types";

import { activeAgreement, settleAgreements } from "./agreements";
import { toCalendar } from "./calendar";
import { BUILDING_TYPES, ROAD } from "./catalog";
import { demolishBuilding } from "./commands";
import { Simulation } from "./engine";
import { rectEdgeNeighbors } from "./geometry";
import { toCentavos } from "./money";
import { droughtShare, trunkRoute, waterSeller } from "./regional-water";
import { DEFAULT_SETTINGS } from "./settings";
import { checkRepeatedHours } from "./systems/utilities";
import { World } from "./world";

/** A starter town with no regional import, so what its taps draw comes from its own sources. */
function town(): Simulation {
	let sim = createSmallWorld({ connections: { waterImport: 0 } }, { trackChanges: false });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	let account = sim.world.data.governments[sim.player]?.account ?? "";
	sim.world.transfer(sim.world.data.city.external, account, toCentavos(100_000_000), "grant");
	return sim;
}

/** The first lot beside a street where `building` may be placed. */
function streetLot(sim: Simulation, building: string): { x: number; y: number } {
	let type = sim.world.content.buildings[building];
	if (type === undefined) throw new Error(`no ${building} type`);
	let { transport } = sim.world.layers;
	for (let y = 0; y < transport.height; y++) {
		for (let x = 0; x < transport.width; x++) {
			let command: Command = { type: "place-building", actor: sim.player, building, x, y };
			if (isFailure(sim.preview(command))) continue;
			let edge = rectEdgeNeighbors({ x, y, width: type.width, height: type.height });
			if (edge.some((tile) => transport.inBounds(tile) && transport.get(tile) !== ROAD.none)) {
				return { x, y };
			}
		}
	}
	throw new Error(`no street lot for ${building}`);
}

/** Places `building` beside a street and finishes building it at once. */
function standing(sim: Simulation, building: string): Building {
	let lot = streetLot(sim, building);
	let placed = sim.execute({ type: "place-building", actor: sim.player, building, ...lot });
	expect(isSuccess(placed)).toBe(true);
	let found = sim.world.buildings().find((each) => each.x === lot.x && each.y === lot.y);
	if (found === undefined) throw new Error(`no ${building}`);
	found.status = "operating";
	return found;
}

/** The town with its pump gone and a station and clinic in its place, so the clinic needs it. */
function stationTown(): { sim: Simulation; account: string } {
	let sim = town();
	for (let pump of sim.world.buildings().filter((each) => each.type === "waterPump")) {
		demolishBuilding(sim.world, pump);
	}
	standing(sim, "aqueductStation");
	standing(sim, "clinic");
	return { sim, account: sim.world.data.governments[sim.player]?.account ?? "" };
}

function askForWater(sim: Simulation, capacity = 50_000, years = 10): Command {
	return { type: "propose-agreement", actor: sim.player, kind: "bulk-water", capacity, years };
}

describe("regional supply by aqueduct", () => {
	test("the province holding the land along the map's edge is the one that sells", () => {
		let settings = DEFAULT_SETTINGS;
		let sim = Simulation.create({ seed: "growth", width: 512, height: 384, settings });
		let government = sim.world.data.governments[sim.player];
		if (government === undefined) throw new Error("no player government");

		expect(waterSeller(sim.world, government)?.id).toBe("g-ar-ba");
	});

	test("a map the city fills is sold water by the government above it", () => {
		let sim = town();
		expect(isSuccess(sim.execute(askForWater(sim)))).toBe(true);
		let agreement = activeAgreement(sim.world, sim.player, "bulk-water");

		expect(agreement?.counterparty).toBe("g-ar");
		expect(agreement?.terms).toEqual({
			buyer: sim.player,
			seller: "g-ar",
			capacity: 50_000,
			pricePerCubicMetre: 0.6,
			droughtCut: 0.2,
			years: 10,
		});
	});

	test("a station delivers nothing without an agreement and supplies the town with one", () => {
		let { sim, account } = stationTown();
		sim.advance(24);
		expect(sim.world.data.meter.current.bulkWater?.[account]).toBeUndefined();

		sim.execute(askForWater(sim));
		sim.advance(24);
		expect(sim.world.data.meter.current.bulkWater?.[account]).toBeGreaterThan(0);
	});

	test("an hour repeated while the agreement starts and ends books what a fresh solve books", () => {
		let { sim, account } = stationTown();
		let differences = checkRepeatedHours(sim.world);
		sim.advance(24);
		sim.execute(askForWater(sim));
		sim.advance(24);
		let agreement = activeAgreement(sim.world, sim.player, "bulk-water");
		sim.execute({ type: "terminate-agreement", actor: sim.player, agreement: agreement?.id ?? "" });
		sim.advance(24);

		expect(sim.world.data.meter.current.bulkWater?.[account]).toBeGreaterThan(0);
		expect(differences).toEqual([]);
	});

	test("each month bills the buyer for what its stations drew, at the agreed price", () => {
		let sim = town();
		sim.execute(askForWater(sim));
		let { governments, meter } = sim.world.data;
		let buyer = governments[sim.player]?.account ?? "";
		let seller = governments["g-ar"]?.account ?? "";
		meter.closed.bulkWater = { [buyer]: 1_000 };
		let before = { buyer: sim.world.balance(buyer), seller: sim.world.balance(seller) };
		settleAgreements(sim.world);

		expect(sim.world.balance(buyer)).toBe(before.buyer - toCentavos(600));
		expect(sim.world.balance(seller)).toBe(before.seller + toCentavos(600));
	});

	test("a regional drought cuts deliveries by up to the agreed share", () => {
		let { world } = createSmallWorld({}, { trackChanges: false });
		let month = toCalendar(world.data.time).month - 1;
		let normal = world.data.config.climate.months[month]?.rainfall ?? 0;
		let at = (share: number) => {
			world.data.weather.rainfall = normal * share;
			return droughtShare(world, 0.2);
		};

		expect([at(1.2), at(1), at(0.75), at(0.5), at(0.1)]).toEqual([1, 1, 0.9, 0.8, 0.8]);
	});

	test("a station's price carries its trunk main from the map's nearest edge, by the metre", () => {
		let sim = town();
		let lot = streetLot(sim, "aqueductStation");
		let route = trunkRoute(sim.world, { ...lot, width: 4, height: 4 });
		let command: Command = {
			type: "place-building",
			actor: sim.player,
			building: "aqueductStation",
			...lot,
		};
		let preview = sim.preview(command);
		if (isFailure(preview)) throw preview.error;

		expect(preview.data.trunk).toEqual({
			length: route.length * 10,
			cost: toCentavos(route.length * 10 * 1_200),
		});
		expect(preview.data.cost).toBeGreaterThanOrEqual(
			toCentavos(1_000_000) + (preview.data.trunk?.cost ?? 0),
		);
	});

	test("a second ask while one stands, or an offer the seller does not make, is refused", () => {
		let sim = town();
		let odd = sim.preview(askForWater(sim, 75_000));
		expect(isFailure(odd) && odd.error.code).toBe("invalid-agreement");

		sim.execute(askForWater(sim));
		let again = sim.preview(askForWater(sim, 200_000));
		expect(isFailure(again) && again.error.code).toBe("invalid-agreement");
	});

	test("a game saved before regional supply gets the stations to build", () => {
		let state = createSmallWorld().world.toJSON();
		let buildings = { ...state.content.buildings };
		delete buildings.aqueductStation;
		let old: WorldStateV57 = { ...state, version: 57, content: { ...state.content, buildings } };

		expect(World.fromJSON(old).content.buildings.aqueductStation).toEqual(
			BUILDING_TYPES.aqueductStation,
		);
	});
});
