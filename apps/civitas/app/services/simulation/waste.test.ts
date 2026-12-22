/**
 * Tests for municipal waste: what homes and workplaces make, the region collecting it from a new
 * town, the city's own depots and landfills taking over, and the backlog where trucks run short.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Building } from "./types";
import type { World } from "./world";

import { activeAgreement, settleAgreements } from "./agreements";
import { DAY, MONTH } from "./calendar";
import { explain } from "./diagnostics";
import { PRESETS } from "./settings";
import {
	buildingWasteKg,
	collectDay,
	GRACE_DAYS,
	HOME_KG_PER_RESIDENT,
	REGIONAL_PRICE_PER_TONNE,
	runWasteDay,
	startWaste,
	TRUCK_TONNES_PER_DAY,
	wasteByDistrict,
	wasteQuote,
	wasteTruckTrips,
} from "./waste";
import { districtOf } from "./zones";

/** An operating building of `type` at `x`, `y`, owned by `owner` or the city's businesses. */
function place(
	world: World,
	type: string,
	x: number,
	y: number,
	fill: { residents?: number; owner?: string } = {},
): Building {
	let building: Building = {
		id: world.nextId("b"),
		type,
		x,
		y,
		width: 1,
		height: 1,
		owner: fill.owner ?? world.data.city.businesses,
		status: "operating",
		network: 0,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents: fill.residents ?? 0,
		workers: 0,
	};
	world.addBuilding(building);
	return building;
}

/** The player government's account, which owns the city's depots and landfills. */
function cityAccount(world: World): string {
	return world.data.governments[world.data.player.government]!.account;
}

/** A small world collecting waste, its grace month already behind it. */
function collectingWorld(): World {
	let world = createSmallWorld({ settings: PRESETS.realistic }, { trackChanges: false }).world;
	world.data.waste = startWaste(world.data.time - (GRACE_DAYS + 1) * DAY);
	return world;
}

describe("waste made", () => {
	test("follows residents, richer households throwing away more", () => {
		let world = collectingWorld();
		let poor = place(world, "house", 2, 2, { residents: 10 });
		poor.classes = [10, 0, 0, 0, 0, 0, 0, 0];
		let rich = place(world, "house", 3, 2, { residents: 10 });
		rich.classes = [0, 0, 0, 0, 0, 0, 10, 0];
		let capabilities = {};

		let poorKg = buildingWasteKg(poor, capabilities, "residential");
		let richKg = buildingWasteKg(rich, capabilities, "residential");

		expect(poorKg).toBeLessThan(10 * HOME_KG_PER_RESIDENT);
		expect(richKg).toBeGreaterThan(10 * HOME_KG_PER_RESIDENT);
		expect(richKg / poorKg).toBeGreaterThan(1.5);
		expect(richKg / poorKg).toBeLessThan(2.5);
	});

	test("sums each district's buildings in tonnes a day", () => {
		let world = collectingWorld();
		let home = place(world, "house", 2, 2, { residents: 1_000 });

		let made = wasteByDistrict(world);

		expect(made.get(districtOf(world, home))).toBeCloseTo((1_000 * HOME_KG_PER_RESIDENT) / 1_000);
	});

	test("follows the day's residents, so a game loaded mid-week collects what the running one does", () => {
		let world = collectingWorld();
		let home = place(world, "house", 2, 2, { residents: 1_000 });
		wasteByDistrict(world);
		home.residents = 2_000;
		world.data.time += DAY;

		let made = wasteByDistrict(world);

		expect(made.get(districtOf(world, home))).toBeCloseTo((2_000 * HOME_KG_PER_RESIDENT) / 1_000);
	});
});

describe("a new game", () => {
	test("has the region collecting its waste from the first day", () => {
		let world = createSmallWorld({ settings: PRESETS.realistic }).world;

		expect(world.data.waste).toBeDefined();
		expect(activeAgreement(world, world.data.player.government, "waste-collection")).toBeDefined();
	});

	test("in sandbox makes no waste", () => {
		let world = createSmallWorld({ settings: PRESETS.sandbox }).world;

		expect(world.data.waste).toBeUndefined();
	});

	test("pays the region for each tonne it collected at the month's close", () => {
		let sim = createSmallWorld({ settings: PRESETS.realistic }, { trackChanges: false });
		let world = sim.world;
		place(world, "house", 2, 2, { residents: 1_000 });
		let agreement = activeAgreement(world, world.data.player.government, "waste-collection")!;
		let account = cityAccount(world);
		let provider = world.data.governments[agreement.counterparty]!.account;

		runWasteDay(world);
		world.data.time += MONTH;
		runWasteDay(world);
		let tonnes = world.data.waste!.regionalLastMonth;
		let paid = world.balance(account);
		let received = world.balance(provider);
		settleAgreements(world);

		expect(tonnes).toBeCloseTo(0.6);
		expect(paid - world.balance(account)).toBe(Math.round(tonnes * REGIONAL_PRICE_PER_TONNE * 100));
		expect(world.balance(provider) - received).toBe(paid - world.balance(account));
	});
});

describe("collection", () => {
	test("takes a district's waste to the landfill its depot reaches", () => {
		let world = collectingWorld();
		let owner = cityAccount(world);
		let home = place(world, "house", 2, 2, { residents: 1_000 });
		place(world, "wasteDepot", 4, 4, { owner });
		let landfill = place(world, "landfill", 5, 5, { owner });

		let day = collectDay(world, world.data.waste!, false);

		expect(day.collected).toBeCloseTo(0.6);
		expect(day.backlog).toBe(0);
		expect(world.data.waste!.filled[landfill.id]).toBeCloseTo(0.6);
		expect(world.data.waste!.routes).toEqual([
			{
				district: districtOf(world, home),
				depotDistrict: districtOf(world, home),
				destinationDistrict: districtOf(world, home),
				tonnes: expect.closeTo(0.6),
			},
		]);
	});

	test("leaves what its trucks cannot carry waiting, and clears it once they can", () => {
		let world = collectingWorld();
		let owner = cityAccount(world);
		let trucks = 4 * TRUCK_TONNES_PER_DAY;
		place(world, "house", 2, 2, { residents: Math.round((trucks * 1.5 * 1_000) / 0.6) });
		place(world, "wasteDepot", 4, 4, { owner });
		place(world, "landfill", 5, 5, { owner });
		let state = world.data.waste!;

		let first = collectDay(world, state, false);

		expect(first.collected).toBeCloseTo(trucks);
		expect(first.backlog).toBeCloseTo(trucks / 2);
		expect(first.districts[0]?.days).toBeCloseTo(1 / 3);

		place(world, "wasteDepot", 6, 6, { owner });
		let second = collectDay(world, state, false);

		expect(second.backlog).toBe(0);
	});

	test("keeps no backlog during a newly collecting city's grace month", () => {
		let world = collectingWorld();
		world.data.waste = startWaste(world.data.time);
		place(world, "house", 2, 2, { residents: 1_000 });

		let day = collectDay(world, world.data.waste, false);

		expect(day.backlog).toBe(0);
	});

	test("hands the region what the city's trucks leave while its agreement holds", () => {
		let world = collectingWorld();
		place(world, "house", 2, 2, { residents: 1_000 });

		let day = collectDay(world, world.data.waste!, true);

		expect(day.regional).toBeCloseTo(0.6);
		expect(day.backlog).toBe(0);
	});

	test("stops sending waste to a dump once it is full", () => {
		let world = collectingWorld();
		let owner = cityAccount(world);
		place(world, "house", 2, 2, { residents: 1_000 });
		place(world, "wasteDepot", 4, 4, { owner });
		let dump = place(world, "openDump", 5, 5, { owner });
		world.data.waste!.filled[dump.id] = 25_600;

		let day = collectDay(world, world.data.waste!, false);

		expect(day.collected).toBe(0);
		expect(day.sites).toEqual([{ building: dump.id, type: "openDump", fill: 1, yearsLeft: null }]);
	});

	test("charges the landfill's owner for each tonne it buries", () => {
		let world = collectingWorld();
		let owner = cityAccount(world);
		place(world, "house", 2, 2, { residents: 10_000 });
		place(world, "wasteDepot", 4, 4, { owner });
		place(world, "landfill", 5, 5, { owner });
		let before = world.balance(owner);

		collectDay(world, world.data.waste!, false);

		expect(before - world.balance(owner)).toBe(Math.round(6 * 12 * 100));
	});
});

describe("what the city hears", () => {
	test("names districts whose waste waits and sites nearly full", () => {
		let world = collectingWorld();
		let owner = cityAccount(world);
		place(world, "house", 2, 2, { residents: 1_000 });
		let dump = place(world, "openDump", 5, 5, { owner });
		world.data.waste!.filled[dump.id] = 25_600 - 100;
		place(world, "wasteDepot", 4, 4, { owner });
		place(world, "house", 3, 3, { residents: 99_000 });
		world.report("waste", collectDay(world, world.data.waste!, false));

		let ids = explain(world.diagnostics).map((each) => each.id);

		expect(ids).toContain("waste.backlog");
		expect(ids).toContain("waste.site-filling");
	});
});

describe("sites", () => {
	test("report the years of room left at the day's intake", () => {
		let world = collectingWorld();
		let owner = cityAccount(world);
		place(world, "house", 2, 2, { residents: 10_000 });
		place(world, "wasteDepot", 4, 4, { owner });
		let landfill = place(world, "landfill", 5, 5, { owner });

		let day = collectDay(world, world.data.waste!, false);

		let site = day.sites.find((each) => each.building === landfill.id);
		expect(site?.yearsLeft).toBeCloseTo((213_000 - 6) / (6 * 360));
	});
});

describe("the service quote", () => {
	test("prices a small town cheaper from the region and a large city cheaper on its own", () => {
		let world = collectingWorld();

		let town = wasteQuote(world, 3);
		let city = wasteQuote(world, 60);

		expect(town.regional).toBe(3 * 30 * 80);
		expect(town.regional).toBeLessThan(town.own);
		expect(city.own).toBeLessThan(city.regional);
	});

	test("reports the city's own collection capacity", () => {
		let world = collectingWorld();
		let owner = cityAccount(world);
		place(world, "wasteDepot", 4, 4, { owner });
		place(world, "landfill", 5, 5, { owner });

		expect(collectDay(world, world.data.waste!, false).capacity).toBe(4 * TRUCK_TONNES_PER_DAY);
	});
});

describe("truck trips", () => {
	test("run from the depot to each district, on to the site and back, a pass per load", () => {
		let world = collectingWorld();
		world.data.waste!.routes = [
			{ district: 2, depotDistrict: 1, destinationDistrict: 3, tonnes: 12 },
			{ district: 1, depotDistrict: 1, destinationDistrict: 3, tonnes: 6 },
		];

		expect(wasteTruckTrips(world)).toEqual([
			{ from: 1, to: 2, perDay: 2 },
			{ from: 1, to: 3, perDay: 1 },
			{ from: 2, to: 3, perDay: 2 },
			{ from: 3, to: 1, perDay: 3 },
		]);
	});

	test("return the same list while whole passes stay the same", () => {
		let world = collectingWorld();
		world.data.waste!.routes = [
			{ district: 2, depotDistrict: 1, destinationDistrict: 3, tonnes: 10 },
		];
		let first = wasteTruckTrips(world);
		world.data.waste!.routes = [
			{ district: 2, depotDistrict: 1, destinationDistrict: 3, tonnes: 11 },
		];

		expect(wasteTruckTrips(world)).toBe(first);
		expect(first[0]).toEqual({ from: 1, to: 2, perDay: 2 });
	});
});

describe("turning waste on", () => {
	test("starts the region collecting, with a grace month before any backlog", () => {
		let sim = createSmallWorld({ settings: { ...PRESETS.realistic, waste: "off" } });
		let actor = sim.world.data.player.government;

		let result = sim.execute({ type: "start-waste-collection", actor });

		expect(isSuccess(result)).toBe(true);
		expect(sim.world.data.config.settings.waste).toBe("collected");
		expect(sim.world.data.waste?.graceUntil).toBe(sim.world.data.time + GRACE_DAYS * DAY);
		expect(activeAgreement(sim.world, actor, "waste-collection")).toBeDefined();
	});

	test("asks the region back once its agreement has ended, keeping the city's waste", () => {
		let sim = createSmallWorld({ settings: PRESETS.realistic });
		let actor = sim.world.data.player.government;
		let agreement = activeAgreement(sim.world, actor, "waste-collection")!;
		expect(
			isSuccess(sim.execute({ type: "terminate-agreement", actor, agreement: agreement.id })),
		).toBe(true);
		sim.world.data.waste!.backlog = { "3": 2 };

		expect(isSuccess(sim.execute({ type: "start-waste-collection", actor }))).toBe(true);
		expect(activeAgreement(sim.world, actor, "waste-collection")).toBeDefined();
		expect(sim.world.data.waste!.backlog).toEqual({ "3": 2 });
	});

	test("is refused while the region already collects", () => {
		let sim = createSmallWorld({ settings: PRESETS.realistic });
		let actor = sim.world.data.player.government;

		expect(isSuccess(sim.execute({ type: "start-waste-collection", actor }))).toBe(false);
	});
});
