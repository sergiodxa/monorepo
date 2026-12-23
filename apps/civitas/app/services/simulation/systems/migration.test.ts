/**
 * Tests for migration driven by causes: households move in for vacant homes when what they would
 * keep each month beats what the region offers, services enter as costs and parks as a valued
 * amenity, and households leave when savings run out or the region pays better than moving costs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { WorldOverrides } from "~/app/test/simulation";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Simulation } from "../engine";
import type { GameSettings } from "../settings";

import { DAY, MONTH, WEEK } from "../calendar";
import { BUILDING_TYPES } from "../catalog";
import { rectTiles } from "../geometry";
import { WEEKLY_DEPARTURE_LIMIT } from "../growth";
import { arrivingHousehold, MOVING_COST_SPREAD, regionDepartureShare } from "../households";
import { toCentavos } from "../money";
import { DEFAULT_SETTINGS } from "../settings";

/**
 * Places `building` on the first unzoned lot, row by row, that the player may build on and that
 * fronts a road to the region, so it serves the city and takes no land from its zones.
 */
function placeOnSpareLot(sim: Simulation, building: string) {
	let { width, height } = sim.world.data.config;
	let size = {
		width: BUILDING_TYPES[building]?.width ?? 1,
		height: BUILDING_TYPES[building]?.height ?? 1,
	};
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let lot = { x, y, ...size };
			if (sim.world.network().accessOf(lot) !== sim.world.regionalComponent()) continue;
			if ([...rectTiles(lot)].some((tile) => sim.world.layers.zoning.get(tile) !== 0)) continue;
			let command = { type: "place-building", actor: sim.player, building, x, y } as const;
			if (isSuccess(sim.preview(command))) {
				sim.execute(command);
				return;
			}
		}
	}
	expect.fail(`no spare lot for ${building}`);
}

/**
 * The starter city with its utilities, founded with `config`, with housing pressure off so rent
 * prices nobody out and each test sees only the cause it sets up.
 */
function starterCity(config: WorldOverrides = {}): Simulation {
	let sim = createSmallWorld(config, { trackChanges: false });
	let { settings } = sim.world.data.config;
	sim.world.data.config.settings = { ...settings, housingPressure: "off" };
	buildStarterUtilities(sim, layoutStarterCity(sim));
	return sim;
}

/** Totals of each population flow over the next `months` whole months. */
function flowsOver(sim: Simulation, months: number) {
	let totals = { arrivals: 0, departures: 0 };
	let start = Math.floor(sim.world.data.time / MONTH);
	for (let month = start + 1; month <= start + months; month++) {
		sim.advanceTo(month * MONTH);
		let closed = sim.world.data.populationFlows.previous;
		totals.arrivals += closed.arrivals ?? 0;
		totals.departures += closed.departures ?? 0;
	}
	return totals;
}

describe("the arriving household's budget", () => {
	test("is wages less rent, income and property tax and bills, less service shortfalls, plus parks", () => {
		let sim = starterCity();
		sim.advanceTo(3 * MONTH);

		let budget = arrivingHousehold(sim.world);

		expect(budget).not.toBeNull();
		if (budget === null) return;
		expect(budget.wages).toBeGreaterThan(0);
		expect(budget.rent).toBeGreaterThan(0);
		expect(budget.value).toBeCloseTo(
			budget.wages -
				budget.rent -
				budget.incomeTax -
				budget.propertyTax -
				budget.bills -
				budget.schooling -
				budget.healthcare +
				budget.recreation,
			6,
		);
	});

	test("is null while the city has no vacant dwelling", () => {
		let sim = createSmallWorld({}, { trackChanges: false });

		expect(arrivingHousehold(sim.world)).toBeNull();
	});
});

describe("arrivals", () => {
	/** Residents the starter city founded with `config` holds after three months. */
	function settled(config: WorldOverrides, prepare?: (sim: Simulation) => void): number {
		let sim = starterCity(config);
		prepare?.(sim);
		sim.advanceTo(3 * MONTH);
		return sim.world.data.stats.population;
	}

	test("higher rent settles fewer households", () => {
		let cheap = settled({ prices: { rentPerSquareMeter: 5 } });
		let dear = settled({ prices: { rentPerSquareMeter: 25 } });

		expect(cheap).toBeGreaterThan(dear);
		expect(dear).toBe(0);
	});

	test("a better-paid region settles fewer households", () => {
		let poor = settled({ migration: { referenceIncome: 300 } });
		let rich = settled({ migration: { referenceIncome: 1_500 } });

		expect(poor).toBeGreaterThan(rich);
	});

	test("a shortage of school seats, costed for families, settles fewer households", () => {
		let free = settled({ prices: { schoolShortfall: 0 } });
		let costly = settled({ prices: { schoolShortfall: 600 } });

		expect(free).toBeGreaterThan(costly);
	});

	test("a park settles more households only through what they would pay for open space, never through its dearer rents", () => {
		let park = (sim: Simulation) => placeOnSpareLot(sim, "park");

		expect(BUILDING_TYPES.park?.capabilities.recreation).toBeGreaterThan(0);
		expect(settled({ prices: { recreationValue: 0 } }, park)).toBeLessThanOrEqual(
			settled({ prices: { recreationValue: 0 } }),
		);
		expect(settled({ prices: { recreationValue: 200 } }, park)).toBeGreaterThan(
			settled({ prices: { recreationValue: 200 } }),
		);
	});

	test("nobody moves in without a vacant home", () => {
		let sim = createSmallWorld({}, { trackChanges: false });

		expect(flowsOver(sim, 6).arrivals).toBe(0);
	});
});

describe("departures", () => {
	test("unemployed households leave once their savings no longer cover a month's living costs", () => {
		let run = (savings: number) => {
			let sim = starterCity({ migration: { movingCost: Number.MAX_SAFE_INTEGER } });
			sim.advanceTo(6 * MONTH);
			sim.world.data.config.connections.regionalJobs = 0;
			sim.advanceTo(6 * MONTH + DAY);
			expect(sim.world.data.stats.unemployed).toBeGreaterThan(0);
			let { households, external } = sim.world.data.city;
			sim.world.transfer(households, external, sim.world.balance(households), "test-drain");
			sim.world.transfer(external, households, toCentavos(savings), "test-savings");
			let before = sim.world.data.populationFlows.current.departures ?? 0;
			sim.advanceTo(6 * MONTH + DAY + WEEK);
			return (sim.world.data.populationFlows.current.departures ?? 0) - before;
		};

		expect(run(0)).toBeGreaterThan(0);
		expect(run(10_000_000)).toBe(0);
	});

	test("households leave when the region beats the city by more than it costs to move", () => {
		let leave = (referenceIncome: number, movingCost: number) => {
			let sim = starterCity({ migration: { referenceIncome: 300, movingCost } });
			sim.advanceTo(12 * MONTH);
			sim.world.data.config.migration.referenceIncome = referenceIncome;
			let { departures } = flowsOver(sim, 6);
			let taken =
				sim.world.data.ledger.previous[sim.world.data.city.households]?.["emigrant-savings"];
			expect(departures > 0).toBe((taken ?? 0) < 0);
			return departures;
		};

		expect(leave(300, 3_000)).toBe(0);
		expect(leave(20_000, 3_000)).toBeGreaterThan(0);
		expect(leave(20_000, Number.MAX_SAFE_INTEGER)).toBe(0);
	});
});

describe("the share of households the region lures away", () => {
	test("rises evenly from none to all across the spread of moving costs, half at the configured cost", () => {
		let cost = 3_000;
		let months = 24;
		let lead = (repaid: number) => (repaid * cost) / months;

		expect(regionDepartureShare(0, months, cost)).toBe(0);
		expect(regionDepartureShare(lead(1 - MOVING_COST_SPREAD), months, cost)).toBe(0);
		expect(regionDepartureShare(lead(1), months, cost)).toBeCloseTo(0.5, 9);
		expect(regionDepartureShare(lead(1 + MOVING_COST_SPREAD), months, cost)).toBe(1);
		expect(regionDepartureShare(lead(2), months, cost)).toBe(1);
	});

	test("a household value a few units either side of the line moves departures a little, not all or nothing", () => {
		let cost = 3_000;
		let months = 24;
		let below = regionDepartureShare(900 - 769, months, cost);
		let above = regionDepartureShare(900 - 791, months, cost);

		expect(below - above).toBeLessThan(0.2);
		expect(below).toBeGreaterThan(0);
		expect(above).toBeGreaterThan(0);
		expect(below).toBeLessThan(1);
	});
});

describe("what the region hears of schools and care", () => {
	/** The starter city run for three months under `rules`, with the region's repute after it. */
	function heardAfter(rules: GameSettings["missingServices"]) {
		let sim = starterCity();
		sim.world.data.config.settings.missingServices = rules;
		sim.advanceTo(3 * MONTH);
		return sim.world.data.serviceRepute;
	}

	test("a felt game saves what the region has heard, trailing the access residents get", () => {
		let heard = heardAfter("felt");

		expect(heard).toBeDefined();
		expect(heard?.school).toBeGreaterThan(0);
		expect(heard?.school).toBeLessThanOrEqual(1);
	});

	test("a light game weighs today's access and keeps no repute", () => {
		expect(heardAfter("light")).toBeUndefined();
	});
});

describe("departures under a growing pace", () => {
	test("leave at most a quarter of a percent of residents a week, so a crisis empties a city gradually", () => {
		let weekOfLeaving = (growthPace: GameSettings["growthPace"]) => {
			let sim = starterCity({
				migration: { referenceIncome: 300, movingCost: 3_000 },
				settings: { ...DEFAULT_SETTINGS, growthPace },
			});
			sim.advanceTo(12 * MONTH);
			sim.world.data.config.migration.referenceIncome = 20_000;
			let residents = sim.world.data.stats.population;
			let before = sim.world.data.populationFlows.current.departures ?? 0;
			sim.advanceTo(12 * MONTH + WEEK);
			let departures = (sim.world.data.populationFlows.current.departures ?? 0) - before;
			return { departures, limit: Math.ceil(residents * WEEKLY_DEPARTURE_LIMIT) };
		};

		let fixed = weekOfLeaving("fixed");
		let normal = weekOfLeaving("normal");

		expect(fixed.departures).toBeGreaterThan(fixed.limit);
		expect(normal.departures).toBeGreaterThan(0);
		expect(normal.departures).toBeLessThanOrEqual(normal.limit);
	});
});

describe("regional labour", () => {
	test("workers commuting in from the region staff the first businesses before anyone lives in the city", () => {
		let sim = starterCity({ migration: { arrivalShare: 0 } });
		sim.advanceTo(3 * MONTH);

		expect(sim.world.data.stats.population).toBe(0);
		expect(sim.world.data.stats.inboundCommuters).toBeGreaterThan(0);
		let workers = sim.world.buildings().reduce((sum, building) => sum + building.workers, 0);
		expect(workers).toBe(sim.world.data.stats.inboundCommuters);
	});

	test("without regional labour, nothing staffs a city nobody lives in", () => {
		let sim = starterCity({ migration: { arrivalShare: 0 }, connections: { regionalLabor: 0 } });
		sim.advanceTo(3 * MONTH);

		let industry = sim.world
			.buildings()
			.filter((building) => BUILDING_TYPES[building.type]?.category === "industrial");
		expect(industry).toEqual([]);
		expect(sim.world.data.stats.inboundCommuters).toBe(0);
	});

	test("their wages leave the city with them", () => {
		let sim = starterCity({ migration: { arrivalShare: 0 } });
		sim.advanceTo(3 * MONTH);

		let ledger = sim.world.data.ledger.previous[sim.world.data.city.external] ?? {};
		expect(ledger["commuter-wages"] ?? 0).toBeGreaterThan(0);
		expect(sim.world.data.ledger.previous[sim.world.data.city.households]?.wages ?? 0).toBe(0);
	});
});
