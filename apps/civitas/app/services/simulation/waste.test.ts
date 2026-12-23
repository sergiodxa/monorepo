/**
 * Tests for municipal waste: what homes and workplaces make, the region collecting it from a new
 * town, the city's own depots and landfills taking over, and the backlog where trucks run short.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Building } from "./types";

import { activeAgreement, settleAgreements } from "./agreements";
import { DAY, MONTH } from "./calendar";
import { explain } from "./diagnostics";
import { landValueAt } from "./land-value";
import { toCentavos } from "./money";
import { RECYCLING_PRAISE, updateOpinion } from "./opinion";
import { buildingEmission, exposureAt, exposureBySource } from "./pollution";
import { PRESETS } from "./settings";
import { runningCost } from "./wages";
import {
	ASH_SHARE,
	BURNED_SHARE,
	BURNING_DAYS,
	buildingWasteKg,
	collectDay,
	dirtShare,
	DIRTY_ADULT_CARE,
	DIRTY_CHILD_CARE,
	dirtyCare,
	FILTHY_DAYS,
	RECYCLED_MATERIAL_PRICE,
	GRACE_DAYS,
	HOME_KG_PER_RESIDENT,
	REGIONAL_PRICE_PER_TONNE,
	runWasteDay,
	startWaste,
	TRUCK_TONNES_PER_DAY,
	UNNOTICED_DAYS,
	wasteFeed,
	wasteByDistrict,
	wasteQuote,
	wasteTruckTrips,
} from "./waste";
import { World } from "./world";
import { districtCentre, districtOf } from "./zones";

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
		let dumpCost = runningCost(world, "openDump");
		expect(day.sites).toEqual([
			{
				building: dump.id,
				type: "openDump",
				fill: 1,
				yearsLeft: null,
				received: 0,
				monthly: toCentavos(dumpCost!.upkeep + dumpCost!.wages),
			},
		]);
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
		expect(town.regional).toBeLessThan(town.own ?? 0);
		expect(city.own).toBeLessThan(city.regional);
	});

	test("prices only what the city can build, and nothing of its own without a depot", () => {
		let world = collectingWorld();
		let without = (...types: string[]) => {
			let state = world.toJSON();
			let buildings = Object.fromEntries(
				Object.entries(state.content.buildings).filter(([id]) => !types.includes(id)),
			);
			return World.fromJSON({ ...state, content: { ...state.content, buildings } });
		};

		let full = wasteQuote(world, 60).own;
		let smallOnly = wasteQuote(without("wasteDepotLarge", "landfill"), 60).own;
		let none = wasteQuote(without("wasteDepotLarge", "wasteDepot"), 60).own;

		expect(Number.isFinite(smallOnly)).toBe(true);
		expect(smallOnly).not.toBe(full);
		expect(none).toBeNull();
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

		sim.takeChanges();

		let result = sim.execute({ type: "start-waste-collection", actor });

		expect(isSuccess(result)).toBe(true);
		expect(sim.world.data.config.settings.waste).toBe("collected");
		expect(sim.takeChanges()).toContainEqual({
			type: "settings",
			settings: sim.world.data.config.settings,
		});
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

describe("dirt", () => {
	test("stays unseen for two days of backlog and builds towards filthy after", () => {
		let world = collectingWorld();
		let home = place(world, "house", 2, 2, { residents: 1_000 });
		let district = String(districtOf(world, home));
		let state = world.data.waste!;

		state.backlog = { [district]: 0.6 * UNNOTICED_DAYS };
		collectDay(world, state, false);
		let unseen = state.dirt?.[district] ?? 0;
		for (let day = 0; day < 40; day++) {
			state.backlog = { [district]: 0.6 * FILTHY_DAYS };
			collectDay(world, state, false);
		}

		expect(unseen).toBeLessThan(0.05);
		expect(state.dirt?.[district]).toBeGreaterThan(0.95);
	});

	test("lists districts past a week of backlog as burning a share of their waste", () => {
		let world = collectingWorld();
		let home = place(world, "house", 2, 2, { residents: 1_000 });
		let district = String(districtOf(world, home));
		let state = world.data.waste!;
		state.backlog = { [district]: 0.6 * (BURNING_DAYS + 1) };

		collectDay(world, state, false);

		expect(state.burning?.[district]).toBeCloseTo(0.6 * BURNED_SHARE, 1);
	});

	test("weighs each district by the residents living in it", () => {
		let world = collectingWorld();
		let dirty = place(world, "house", 2, 2, { residents: 300 });
		place(world, "house", 60, 40, { residents: 100 });
		world.data.waste!.dirt = { [String(districtOf(world, dirty))]: 1 };

		expect(dirtShare(world)).toBeCloseTo(0.75);
	});

	test("raises children's primary and emergency care, and adults' primary care, as the illness it brings builds up", () => {
		let world = collectingWorld();
		world.data.waste!.illness = 0.5;
		let need = {
			primary: 100,
			emergency: 10,
			diagnostics: 5,
			inpatient: 1,
			surgery: 1,
			intensive: 1,
		};

		let extra = dirtyCare(world, need);
		let withAdults = dirtyCare(world, need, { ...need, primary: 400 });

		expect(extra.primary).toBeCloseTo(100 * DIRTY_CHILD_CARE * 0.5);
		expect(extra.emergency).toBeCloseTo(10 * DIRTY_CHILD_CARE * 0.5);
		expect(extra.diagnostics).toBe(0);
		expect(withAdults.primary).toBeCloseTo((100 * DIRTY_CHILD_CARE + 400 * DIRTY_ADULT_CARE) * 0.5);
		expect(withAdults.emergency).toBe(extra.emergency);
	});

	test("brings illness on over months, from the first day of each", () => {
		let world = collectingWorld();
		let home = place(world, "house", 2, 2, { residents: 1_000 });
		world.data.waste!.dirt = { [String(districtOf(world, home))]: 1 };
		world.data.waste!.month -= 1;

		runWasteDay(world);

		expect(world.data.waste!.illness).toBeGreaterThan(0.1);
		expect(world.data.waste!.illness).toBeLessThan(0.3);
	});

	test("lowers the land value of homes in a dirty district", () => {
		let world = collectingWorld();
		let home = place(world, "house", 2, 2, { residents: 1_000 });
		let clean = landValueAt(world, { x: 2, y: 2 }, "homes").lower;
		world.data.waste!.dirt = { [String(districtOf(world, home))]: 1 };
		world.data.time += 1;

		let dirty = landValueAt(world, { x: 2, y: 2 }, "homes");

		expect(dirty.lower).toBeGreaterThan(clean + 0.1);
		expect(dirty.effects.find((effect) => effect.kind === "dirty")?.amount).toBeCloseTo(-0.15);
	});

	test("puts burning waste's smoke into the air", () => {
		let world = collectingWorld();
		let centre = districtCentre(world, 0);
		let before = exposureAt(world, centre).pm25;
		world.data.waste!.burning = { "0": 5 };
		world.data.time += 1;

		expect(exposureAt(world, centre).pm25).toBeGreaterThan(before);
	});
});

describe("approval", () => {
	test("falls as the city's waste piles up, judged against regular collection", () => {
		let sim = createSmallWorld({ settings: PRESETS.realistic }, { trackChanges: false });
		let world = sim.world;
		let home = place(world, "house", 2, 2, { residents: 1_000 });
		world.data.stats.population = 1_000;
		world.data.population[world.municipality]!.cohorts = [0, 0, 300, 400, 300, 0, 0];
		let government = world.data.player.government;
		updateOpinion(world);
		let clean = world.data.opinion.governments[government]!;
		world.data.waste!.dirt = { [String(districtOf(world, home))]: 1 };
		for (let month = 0; month < 24; month++) updateOpinion(world);

		let dirty = world.data.opinion.governments[government]!;

		expect(clean.components.waste?.satisfaction).toBeCloseTo(0.5);
		expect(dirty.components.waste?.satisfaction).toBeLessThan(0.1);
		expect(dirty.approval).toBeLessThan(clean.approval - 0.15);
	});

	test("weighs a day's delay barely more than clean streets, and a buried city most of all", () => {
		let sim = createSmallWorld({ settings: PRESETS.realistic }, { trackChanges: false });
		let world = sim.world;
		let home = place(world, "house", 2, 2, { residents: 1_000 });
		world.data.stats.population = 1_000;
		world.data.population[world.municipality]!.cohorts = [0, 0, 300, 400, 300, 0, 0];
		let government = world.data.player.government;
		updateOpinion(world);
		let clean = world.data.opinion.governments[government]!.approval;
		world.data.waste!.dirt = { [String(districtOf(world, home))]: 0.05 };
		for (let month = 0; month < 6; month++) updateOpinion(world);

		let late = world.data.opinion.governments[government]!.approval;

		expect(late).toBeGreaterThan(clean - 0.02);
	});
});

describe("recycling", () => {
	test("sorts what reaches a plant, sells a share and buries the rest at its landfill", () => {
		let world = collectingWorld();
		let owner = cityAccount(world);
		place(world, "house", 2, 2, { residents: 1_000 });
		place(world, "wasteDepot", 4, 4, { owner });
		let plant = place(world, "recyclingPlant", 6, 6, { owner });
		let landfill = place(world, "landfill", 8, 8, { owner });
		let diverted = world.content.buildings.recyclingPlant!.capabilities.wasteDiverted!;
		let before = world.balance(owner);

		let day = collectDay(world, world.data.waste!, false);

		expect(day.collected).toBeCloseTo(0.6);
		expect(day.sorted).toBeCloseTo(1);
		let sorting = world.content.buildings.recyclingPlant!.capabilities.wasteSorting!;
		expect(day.plants).toEqual([
			{
				building: plant.id,
				use: expect.closeTo(0.6 / sorting),
				received: expect.closeTo(0.6),
				capacity: sorting,
				monthly: expect.any(Number),
				diverted: expect.closeTo(0.6 * diverted),
				earned: expect.closeTo(0.6 * diverted * RECYCLED_MATERIAL_PRICE * 30 * 100, -1),
			},
		]);
		expect(day.sites.find((site) => site.building === landfill.id)?.received).toBeCloseTo(
			0.6 * (1 - diverted),
		);
		expect(world.data.waste!.filled[landfill.id]).toBeCloseTo(0.6 * (1 - diverted));
		expect(world.data.waste!.routes[0]?.onward?.tonnes).toBeCloseTo(0.6 * (1 - diverted));
		let sales = 0.6 * diverted * RECYCLED_MATERIAL_PRICE;
		let costs = 0.6 * 30 + 0.6 * (1 - diverted) * 12;
		expect(world.balance(owner) - before).toBeCloseTo((sales - costs) * 100, -1);
	});

	test("sends straight to the landfill what a full plant cannot sort", () => {
		let world = collectingWorld();
		let owner = cityAccount(world);
		let sorting = world.content.buildings.recyclingPlant!.capabilities.wasteSorting!;
		place(world, "house", 2, 2, { residents: Math.round((sorting * 2 * 1_000) / 0.6) });
		place(world, "wasteDepotLarge", 4, 4, { owner });
		place(world, "wasteDepotLarge", 12, 4, { owner });
		place(world, "recyclingPlant", 20, 6, { owner });
		place(world, "landfill", 8, 8, { owner });

		let day = collectDay(world, world.data.waste!, false);

		expect(day.backlog).toBe(0);
		expect(day.sorted).toBeCloseTo(0.5, 1);
		expect(day.plants[0]?.use).toBeCloseTo(1);
	});

	test("leaves waste with a plant but no landfill for the trucks to take elsewhere", () => {
		let world = collectingWorld();
		let owner = cityAccount(world);
		place(world, "house", 2, 2, { residents: 1_000 });
		place(world, "wasteDepot", 4, 4, { owner });
		place(world, "recyclingPlant", 6, 6, { owner });

		let day = collectDay(world, world.data.waste!, false);

		expect(day.collected).toBe(0);
		expect(day.sorted).toBe(0);
	});

	test("pleases residents a little, beyond clean streets, in proportion to what is sorted", () => {
		let sim = createSmallWorld({ settings: PRESETS.realistic }, { trackChanges: false });
		let world = sim.world;
		place(world, "house", 2, 2, { residents: 1_000 });
		world.data.stats.population = 1_000;
		world.data.population[world.municipality]!.cohorts = [0, 0, 300, 400, 300, 0, 0];
		let government = world.data.player.government;
		updateOpinion(world);
		let unsorted = world.data.opinion.governments[government]!;
		world.data.waste!.sorted = 1;
		updateOpinion(world);

		let sorted = world.data.opinion.governments[government]!;

		expect(sorted.components.waste?.satisfaction).toBeCloseTo(0.5 + RECYCLING_PRAISE);
		expect(sorted.approval).toBeGreaterThan(unsorted.approval);
		expect(sorted.approval - unsorted.approval).toBeLessThan(0.05);
	});
});

describe("full sites", () => {
	test("keep half their weight on the land around them", () => {
		let world = collectingWorld();
		let owner = cityAccount(world);
		let dump = place(world, "openDump", 10, 10, { owner });
		let open = landValueAt(world, { x: 12, y: 12 }, "homes");
		world.data.waste!.filled[dump.id] = world.content.buildings.openDump!.capabilities.wasteFill!;
		world.data.time += 1;
		world.data.waste!.day += 1;

		let closed = landValueAt(world, { x: 12, y: 12 }, "homes");

		let amount = (value: typeof open) =>
			value.effects.find((effect) => effect.kind === "dump")?.amount ?? 0;
		expect(amount(closed)).toBeCloseTo(amount(open) / 2);
	});
});

describe("incineration", () => {
	test("burns what reaches an incinerator and sends a quarter on as ash", () => {
		let world = collectingWorld();
		let owner = cityAccount(world);
		place(world, "house", 2, 2, { residents: 1_000 });
		place(world, "wasteDepot", 4, 4, { owner });
		let incinerator = place(world, "incinerator", 6, 6, { owner });
		let landfill = place(world, "landfill", 8, 8, { owner });
		let before = world.balance(owner);

		let day = collectDay(world, world.data.waste!, false);

		expect(day.collected).toBeCloseTo(0.6);
		expect(day.burned).toBeCloseTo(0.6);
		expect(world.data.waste!.burned).toEqual({ [incinerator.id]: expect.closeTo(0.6) });
		expect(world.data.waste!.filled[landfill.id]).toBeCloseTo(0.6 * ASH_SHARE);
		let report = day.plants.find((plant) => plant.building === incinerator.id);
		let feed = wasteFeed(world, incinerator, world.content.buildings.incinerator!.capabilities);
		expect(report?.diverted).toBeCloseTo(0.6 * (1 - ASH_SHARE));
		expect(report?.earned).toBeUndefined();
		expect(report?.smoke?.nox).toBeCloseTo(240 * feed);
		expect(report?.electricity).toBeCloseTo(9_200 * feed);
		let costs = 0.6 * 85 + 0.6 * ASH_SHARE * 12;
		expect(before - world.balance(owner)).toBeCloseTo(costs * 100, -1);
	});

	test("takes what the sorting plants leave, ahead of the landfill", () => {
		let world = collectingWorld();
		let owner = cityAccount(world);
		let sorting = world.content.buildings.recyclingPlant!.capabilities.wasteSorting!;
		place(world, "house", 2, 2, { residents: Math.round((sorting * 2 * 1_000) / 0.6) });
		place(world, "wasteDepotLarge", 4, 4, { owner });
		place(world, "wasteDepotLarge", 12, 4, { owner });
		place(world, "recyclingPlant", 20, 6, { owner });
		place(world, "incinerator", 30, 6, { owner });
		let landfill = place(world, "landfill", 8, 8, { owner });

		let day = collectDay(world, world.data.waste!, false);

		expect(day.sorted).toBeCloseTo(0.5, 1);
		expect(day.burned).toBeCloseTo(sorting, 0);
		let rejects = sorting * (1 - 0.2) + sorting * ASH_SHARE;
		expect(world.data.waste!.filled[landfill.id]).toBeCloseTo(rejects, 0);
	});

	test("runs, supplies power and smokes in proportion to what it burned, in 5% steps", () => {
		let sim = createSmallWorld({ settings: PRESETS.realistic }, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let world = sim.world;
		let generator = world.buildings().find((building) => building.type === "generator")!;
		world.removeBuilding(generator.id);
		let incinerator: Building = { ...generator, id: world.nextId("b"), type: "incinerator" };
		world.addBuilding(incinerator);
		let capabilities = world.content.buildings.incinerator!.capabilities;
		let produced = () => {
			sim.advanceTo(world.data.time + DAY);
			let report = sim.diagnostics().utilities.find((entry) => entry.utility === "electricity");
			return report?.components.find((component) => component.regional)?.produced ?? 0;
		};

		let run = (burned: number) => {
			world.data.waste!.burned = { [incinerator.id]: burned };
			let feed = wasteFeed(world, incinerator, capabilities);
			let nox = buildingEmission(world, incinerator).nox;
			return { feed, nox, power: produced() };
		};

		let idle = run(0);
		let half = run(0.51 * capabilities.wasteBurning!);

		expect(idle).toEqual({ feed: 0, nox: 0, power: 0 });
		expect(half.feed).toBe(0.5);
		expect(half.power).toBeCloseTo(capabilities.electricityProduction! / 2);
		expect(half.nox).toBeCloseTo(capabilities.nox! / 2);
	});

	test("restamps the air around an incinerator the day its intake changes", () => {
		let sim = createSmallWorld({ settings: PRESETS.realistic }, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let world = sim.world;
		let generator = world.buildings().find((building) => building.type === "generator")!;
		world.removeBuilding(generator.id);
		let incinerator: Building = { ...generator, id: world.nextId("b"), type: "incinerator" };
		world.addBuilding(incinerator);
		let capacity = world.content.buildings.incinerator!.capabilities.wasteBurning!;
		let centre = { x: incinerator.x + 5, y: incinerator.y + 5 };
		sim.advanceTo(world.data.time + DAY);
		let noxAt = (burned: number) => {
			world.data.waste!.burned = { [incinerator.id]: burned };
			let sources = exposureBySource(world, centre);
			return Object.values(sources).reduce((sum, exposure) => sum + exposure.nox, 0);
		};

		let idle = noxAt(0);
		let full = noxAt(capacity);
		let half = noxAt(capacity / 2);
		let stopped = noxAt(0);

		expect(full).toBeGreaterThan(idle);
		expect(half - idle).toBeCloseTo((full - idle) / 2, 3);
		expect(stopped).toBeCloseTo(idle, 6);
	});
});
