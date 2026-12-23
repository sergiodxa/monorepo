/**
 * Tests for the live world's bookkeeping: transfers move money without creating or destroying
 * it, bounded accounts never go below zero, the money supply stays constant across years of a
 * growing city, and the event queue runs events in the order they are due.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import {
	buildStarterUtilities,
	createSmallWorld as createCurrentWorld,
	layoutStarterCity,
	moneySupply,
} from "~/app/test/simulation";

import type { Scenario } from "./scenario";
import type { GameSettings } from "./settings";
import type {
	WorldState,
	WorldStateV1,
	WorldStateV2,
	WorldStateV3,
	WorldStateV5,
	WorldStateV6,
	WorldStateV7,
	WorldStateV8,
	WorldStateV9,
	WorldStateV10,
	WorldStateV11,
	WorldStateV12,
	WorldStateV13,
	WorldStateV14,
	WorldStateV15,
	WorldStateV17,
	WorldStateV18,
	WorldStateV20,
	WorldStateV22,
	WorldStateV23,
	WorldStateV24,
	WorldStateV25,
	WorldStateV26,
	WorldStateV27,
	WorldStateV28,
	WorldStateV29,
	WorldStateV30,
	WorldStateV31,
	WorldStateV32,
	WorldStateV33,
	WorldStateV34,
	WorldStateV35,
	WorldStateV36,
	WorldStateV37,
	WorldStateV38,
	WorldStateV39,
	WorldStateV40,
	WorldStateV41,
	WorldStateV42,
	WorldStateV43,
	WorldStateV44,
	WorldStateV45,
	WorldStateV46,
	WorldStateV49,
	WorldStateV50,
	WorldStateV51,
	WorldStateV52,
	WorldStateV53,
	WorldStateV55,
	WorldStateV58,
	WorldStateV59,
	WorldStateV60,
	WorldStateV61,
	WorldStateV62,
	WorldStateV64,
	WorldStateV66,
	WorldStateV67,
	WorldStateV68,
	WorldStateV71,
	WorldStateV72,
	WorldStateV73,
	WorldStateV74,
} from "./types";

import { DAY, MONTH, YEAR } from "./calendar";
import { TERRAIN } from "./catalog";
import { AGE_BANDS } from "./demography";
import { Simulation } from "./engine";
import { TileLayer } from "./layer";
import { isConsistent, seedQualified } from "./qualifications";
import { paintRoads } from "./road-graph";
import { ARGENTINA } from "./scenario";
import { DEFAULT_SETTINGS, PRESETS } from "./settings";
import { restoreState, startFromState } from "./start";
import { capabilitiesOf } from "./technology";
import { emptyMeter, emptyStats, migrateState } from "./world";

/**
 * A small world founded without the property tax and with land valued on list rent, as every save
 * from before them restores, so a migrated save compares equal to one founded today.
 */
function createSmallWorld(
	config: Parameters<typeof createCurrentWorld>[0] = {},
	options: Parameters<typeof createCurrentWorld>[1] = {},
): Simulation {
	let settings: GameSettings = {
		...DEFAULT_SETTINGS,
		...config.settings,
		propertyTax: "none",
		landValuation: "list-rent",
	};
	return createCurrentWorld({ ...config, settings }, options);
}

/**
 * The default settings without waste and with land premiums spendable, as every save from before
 * waste restores.
 */
const WASTELESS: GameSettings = {
	...DEFAULT_SETTINGS,
	waste: "off",
	transitRiders: "drivers",
	truckWear: "off",
	wageLevel: "city",
	traffic: "light",
	landIncome: "spendable",
	wasteTolerance: "everyone",
	streetLitter: "off",
};

/** A fresh small world playing as every save from before waste restores. */
function wastelessWorld(): WorldState {
	return createSmallWorld({ settings: WASTELESS }).snapshot();
}

/** The version every save migrates to: the one a new world is founded at. */
const CURRENT_VERSION = Simulation.create({ width: 8, height: 8 }).snapshot().version;

describe("buildingAt", () => {
	test("answers no building off the map, even where a tile index would wrap onto the next row", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let { width } = sim.world.data.config;
		let building = sim.world.buildings().find((each) => each.y > 0 && each.x === 0);
		let wrapped = building ?? sim.world.buildings().find((each) => each.y > 0);
		if (wrapped === undefined) return expect.fail("no building below the first row");

		expect(sim.world.buildingAt({ x: wrapped.x, y: wrapped.y })?.id).toBe(wrapped.id);
		expect(sim.world.buildingAt({ x: wrapped.x + width, y: wrapped.y - 1 })).toBeUndefined();
		expect(sim.world.buildingAt({ x: wrapped.x - width, y: wrapped.y + 1 })).toBeUndefined();
	});
});

describe("buildings", () => {
	test("lists every building in the order built, through each placement and removal", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let { world } = sim;
		let [first, second] = world.buildings();
		if (first === undefined || second === undefined) return expect.fail("too few buildings");
		let listed = world.buildings();
		listed.pop();

		expect(world.buildings().length).toBe(listed.length + 1);
		world.removeBuilding(first.id);
		expect(world.buildings()[0]?.id).toBe(second.id);
		world.addBuilding(first);
		expect(world.buildings().at(-1)?.id).toBe(first.id);
		expect(world.buildings().map((each) => each.id)).toEqual(Object.keys(world.data.buildings));
		expect(world.buildingCount()).toBe(Object.keys(world.data.buildings).length);
	});
});

describe("transfer", () => {
	test("moves money between accounts and books it on both sides", () => {
		let world = createSmallWorld().world;
		let { businesses, households } = world.data.city;
		let funds = world.balance(businesses);

		let moved = world.transfer(businesses, households, 1_000, "wages");

		expect(moved).toBe(1_000);
		expect(world.balance(businesses)).toBe(funds - 1_000);
		expect(world.balance(households)).toBe(1_000);
		expect(world.data.ledger.current[businesses]?.wages).toBe(-1_000);
		expect(world.data.ledger.current[households]?.wages).toBe(1_000);
	});

	test("a bounded account pays at most its balance and never goes negative", () => {
		let world = createSmallWorld().world;
		let { businesses, households } = world.data.city;
		world.transfer(businesses, households, 500, "wages");

		let moved = world.transfer(households, businesses, 2_000, "rent");

		expect(moved).toBe(500);
		expect(world.balance(households)).toBe(0);
		expect(world.transfer(households, businesses, 100, "rent")).toBe(0);
	});

	test("the external market is unbounded", () => {
		let world = createSmallWorld().world;
		let { external, households } = world.data.city;
		let before = world.balance(external);

		expect(world.transfer(external, households, 5_000_000, "exports")).toBe(5_000_000);
		expect(world.balance(external)).toBe(before - 5_000_000);
	});

	test("moves nothing for a non-positive amount, an unknown account or a self-transfer", () => {
		let world = createSmallWorld().world;
		let { businesses, households } = world.data.city;
		let before = JSON.stringify(world.toJSON());

		expect(world.transfer(businesses, households, 0, "wages")).toBe(0);
		expect(world.transfer(businesses, households, -10, "wages")).toBe(0);
		expect(world.transfer(businesses, "a-nobody", 10, "wages")).toBe(0);
		expect(world.transfer(businesses, businesses, 10, "wages")).toBe(0);
		expect(JSON.stringify(world.toJSON())).toBe(before);
	});
});

describe("money supply", () => {
	test("founding funds the treasury and developers from their funders, so the sum starts at zero", () => {
		let sim = createSmallWorld({ startingFunds: 123_000, startingInvestment: 45_000 });

		expect(sim.world.balance("a-g-ar-caba")).toBe(12_300_000);
		expect(sim.world.balance(sim.world.data.city.businesses)).toBe(4_500_000);
		expect(moneySupply(sim)).toBe(0);
	});

	test("the sum of every balance stays constant across a multi-year run", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let initial = moneySupply(sim);
		let largest = 0;

		for (let month = 1; month <= 60; month++) {
			sim.advanceTo(month * MONTH);
			expect(Math.abs(moneySupply(sim) - initial)).toBeLessThan(1e-3);
			largest = Math.max(largest, sim.world.balance(sim.world.data.city.businesses));
		}
		expect(largest).toBeGreaterThan(1_000_000);
	});
});

describe("schedule", () => {
	test("runs due events by minute, then in the order they were queued", () => {
		let world = createSmallWorld().world;
		world.schedule({ at: 300, type: "construction-complete", building: "b-late" });
		world.schedule({ at: 100, type: "construction-complete", building: "b-first" });
		world.schedule({ at: 100, type: "construction-complete", building: "b-second" });
		world.schedule({ at: 200, type: "construction-complete", building: "b-middle" });

		let due = world.takeDueEvents(200).map((event) => event.building);

		expect(due).toEqual(["b-first", "b-second", "b-middle"]);
		expect(world.data.events.map((event) => event.building)).toEqual(["b-late"]);
	});
});

/** Settings under which the city levies every tax and makes no waste, as every save before levies. */
const LOCAL_TAXES: GameSettings = {
	...DEFAULT_SETTINGS,
	taxAssignment: "local",
	waste: "off",
	transitRiders: "drivers",
	truckWear: "off",
	wageLevel: "city",
	wasteTolerance: "everyone",
	streetLitter: "off",
	traffic: "light",
};

/**
 * Argentina without the province's cities, founding policies or chambers, as every save before them was
 * founded.
 */
const WITHOUT_REGION: Scenario = { ...ARGENTINA, aggregates: [], policies: [], chambers: [] };

/** The limits a save from before them plays with: its whole small map open. */
const OPEN_MAP = {
	cityLimits: "open",
	landPurchase: "full",
	mapSize: "classic",
	studentMigration: "ignored",
	oilMarket: "steady",
	vehicleFuel: "free",
	landIncome: "spendable",
	pensions: "none",
	fertility: "high",
	shopping: "anywhere",
	tenure: "everyone-rents",
	ownership: "residents",
	arrivals: "city-mix",
	sanitation: "off",
} as const;

/**
 * A new world as a save from before housing pressure resumes: rent burden moves nobody, and its
 * roads wear by the rules it was played with.
 */
function unpressured(state: WorldState): WorldState {
	let settings = {
		...state.config.settings,
		housingPressure: "off" as const,
		generationFuel: "free" as const,
		wear: "original" as const,
		streetsOpinion: "ignored" as const,
		missingServices: "light" as const,
		exposureCare: "ignored" as const,
		wages: "flat" as const,
		vacancyRents: "hold" as const,
		cityLimits: "open" as const,
		studentMigration: "ignored" as const,
		oilMarket: "steady" as const,
		vehicleFuel: "free" as const,
		landIncome: "spendable" as const,
		pensions: "none" as const,
		fertility: "high" as const,
		shopping: "anywhere" as const,
		tenure: "everyone-rents" as const,
		ownership: "residents" as const,
		arrivals: "city-mix" as const,
		sanitation: "off" as const,
		landPurchase: "full" as const,
		mapSize: "classic" as const,
	};
	return { ...state, config: { ...state.config, settings } };
}

/** A new world as a save from before opposition bills resumes: only the player proposes. */
function unopposed(state: WorldState): WorldState {
	let settings = {
		...state.config.settings,
		opposition: "silent" as const,
		housingPressure: "off" as const,
		generationFuel: "free" as const,
		wear: "original" as const,
		streetsOpinion: "ignored" as const,
		missingServices: "light" as const,
		exposureCare: "ignored" as const,
		wages: "flat" as const,
		vacancyRents: "hold" as const,
		cityLimits: "open" as const,
		studentMigration: "ignored" as const,
		oilMarket: "steady" as const,
		vehicleFuel: "free" as const,
		landIncome: "spendable" as const,
		pensions: "none" as const,
		fertility: "high" as const,
		shopping: "anywhere" as const,
		tenure: "everyone-rents" as const,
		ownership: "residents" as const,
		arrivals: "city-mix" as const,
		sanitation: "off" as const,
		landPurchase: "full" as const,
		mapSize: "classic" as const,
	};
	return { ...state, config: { ...state.config, settings } };
}

/** A new world as a save from before chambers resumes: playing by decree, with no chamber. */
function byDecree(state: WorldState): WorldState {
	let settings = {
		...state.config.settings,
		legislature: "decree" as const,
		opposition: "silent" as const,
		housingPressure: "off" as const,
		generationFuel: "free" as const,
		wear: "original" as const,
		streetsOpinion: "ignored" as const,
		missingServices: "light" as const,
		exposureCare: "ignored" as const,
		wages: "flat" as const,
		vacancyRents: "hold" as const,
		cityLimits: "open" as const,
		studentMigration: "ignored" as const,
		oilMarket: "steady" as const,
		vehicleFuel: "free" as const,
		landIncome: "spendable" as const,
		pensions: "none" as const,
		fertility: "high" as const,
		shopping: "anywhere" as const,
		tenure: "everyone-rents" as const,
		ownership: "residents" as const,
		arrivals: "city-mix" as const,
		sanitation: "off" as const,
		landPurchase: "full" as const,
		mapSize: "classic" as const,
	};
	return { ...state, config: { ...state.config, settings }, chambers: {} };
}

/**
 * A new world as a save from before groundwater resumes: its aquifers start afresh and yield
 * evenly across the map.
 */
function evenGroundwater(state: WorldState): WorldState {
	let aquifers = state.aquifers.map(({ yields: _yields, ...aquifer }) => aquifer);
	return { ...state, aquifers };
}

describe("migrateState", () => {
	/** A current save in version 17's shape, holding the transport layer its roads paint. */
	function asV17(state: WorldState): WorldStateV17 {
		let { roads, ...rest } = state;
		let transport = new TileLayer(state.config.width, state.config.height);
		paintRoads(roads, transport);
		return { ...rest, version: 17, layers: { ...state.layers, transport: transport.toJSON() } };
	}

	/** A state without the road and line ids and id counter a migration allocates afresh. */
	function unroaded(state: WorldState) {
		let { roads: _roads, utilities: _utilities, nextId: _nextId, ...rest } = state;
		return rest;
	}

	/** A state without the line ids and id counter laying lines under its roads allocates. */
	function unlined(state: WorldState) {
		let { utilities: _utilities, nextId: _nextId, ...rest } = state;
		return rest;
	}

	/** A current save in version 10's shape, the base each older version's save is cut from. */
	function legacy(state: WorldState): WorldStateV10 {
		return { ...asV17(state), version: 10, meter: state.meter.current };
	}

	/** A save's money as versions before 6 held it, in currency units. */
	function inUnits<State extends Pick<WorldState, "accounts" | "ledger">>(state: State): State {
		let accounts = Object.fromEntries(
			Object.entries(state.accounts).map(([id, account]) => [
				id,
				{ ...account, balance: account.balance / 100 },
			]),
		);
		let side = (entries: WorldState["ledger"]["current"]) =>
			Object.fromEntries(
				Object.entries(entries).map(([account, reasons]) => [
					account,
					Object.fromEntries(
						Object.entries(reasons).map(([reason, amount]) => [reason, amount / 100]),
					),
				]),
			);
		return {
			...state,
			accounts,
			ledger: { current: side(state.ledger.current), previous: side(state.ledger.previous) },
		};
	}

	/** The starter city two months in, saved as a version 2 save would hold it. */
	function versionTwoSave(): WorldStateV2 {
		let sim = createSmallWorld({ settings: LOCAL_TAXES }, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(2 * MONTH);
		let current = inUnits(legacy(sim.snapshot()));
		let {
			elevationStep: _step,
			roadMaxClimb: _climb,
			reclaimedWaterDepth: _depth,
			prices,
			...config
		} = current.config;
		let { earthworks: _earthworks, reclamation: _reclamation, ...older } = prices;
		let { populationFlows: _flows, ...state } = current;
		return { ...state, version: 2, config: { ...config, prices: older } };
	}

	test("a version-73 save levies no property tax and values land on list rent", () => {
		let fresh = createSmallWorld({
			settings: { ...DEFAULT_SETTINGS, streetLitter: "off", traffic: "light" },
		}).snapshot();
		let {
			propertyTax: _propertyTax,
			landValuation: _landValuation,
			streetLitter: _litter,
			...settings
		} = fresh.config.settings;
		let governments = Object.fromEntries(
			Object.entries(fresh.governments).map(([id, government]) => {
				let {
					property1: _1,
					property2: _2,
					property3: _3,
					property4: _4,
					property5: _5,
					...taxRates
				} = government.taxRates;
				return [id, { ...government, taxRates }];
			}),
		);
		let save: WorldStateV73 = {
			...fresh,
			version: 73,
			governments,
			config: { ...fresh.config, settings },
		};

		expect(migrateState(save)).toEqual(fresh);
	});

	test("a version-71 save keeps the City of Buenos Aires' pay", () => {
		let fresh = createSmallWorld({
			settings: { ...DEFAULT_SETTINGS, wasteTolerance: "everyone", streetLitter: "off" },
		}).snapshot();
		let { wageLevel: _wageLevel, wasteTolerance: _tolerance, ...settings } = fresh.config.settings;
		let save: WorldStateV71 = { ...fresh, version: 71, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...settings,
					traffic: "light",
					wageLevel: "city",
					wasteTolerance: "everyone",
					streetLitter: "off",
				},
			},
		});
	});

	test("a version-72 save keeps everyone putting up with uncollected waste alike", () => {
		let fresh = createSmallWorld().snapshot();
		let { wasteTolerance: _tolerance, streetLitter: _litter, ...settings } = fresh.config.settings;
		let save: WorldStateV72 = { ...fresh, version: 72, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...settings,
					wasteTolerance: "everyone",
					streetLitter: "off",
					traffic: "light",
				},
			},
		});
	});

	test("a version-74 save keeps playing without street litter", () => {
		let fresh = createSmallWorld().snapshot();
		let { streetLitter: _litter, ...settings } = fresh.config.settings;
		let save: WorldStateV74 = { ...fresh, version: 74, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: { ...fresh.config, settings: { ...settings, streetLitter: "off", traffic: "light" } },
		});
	});

	test("a version-60 save keeps arrivals in the Buenos Aires mix", () => {
		let fresh = wastelessWorld();
		let { arrivals: _arrivals, ...settings } = fresh.config.settings;
		let save: WorldStateV60 = { ...fresh, version: 60, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: { ...settings, arrivals: "city-mix", sanitation: "off" },
			},
		});
	});

	test("saves from before sanitation play without it and can build outfalls and treatment works", () => {
		let fresh = wastelessWorld();
		let { sanitation: _sanitation, ...settings } = fresh.config.settings;
		let buildings = Object.fromEntries(
			Object.entries(fresh.content.buildings).filter(
				([, type]) => type.outfall !== true && type.treatment === undefined,
			),
		);
		let save: WorldStateV61 = {
			...fresh,
			version: 61,
			config: { ...fresh.config, settings },
			content: { ...fresh.content, buildings },
		};

		let migrated = migrateState(save);
		expect(migrated.config.settings.sanitation).toBe("off");
		expect(migrated.content.buildings).toEqual(fresh.content.buildings);
		expect(migrated).toEqual({
			...fresh,
			config: { ...fresh.config, settings: { ...settings, sanitation: "off" } },
		});
	});

	test("saves from before waste play without it, and their city may build depots", () => {
		let fresh = wastelessWorld();
		let { waste: _waste, ...settings } = fresh.config.settings;
		let player = fresh.governments[fresh.player.government]!;
		let governments = {
			...fresh.governments,
			[player.id]: {
				...player,
				powers: player.powers.filter((power) => power !== "urban-services"),
			},
		};
		let save: WorldStateV62 = {
			...fresh,
			version: 62,
			config: { ...fresh.config, settings },
			governments,
		};

		let migrated = migrateState(save);

		expect(migrated.config.settings.waste).toBe("off");
		expect(migrated.governments[player.id]?.powers).toContain("urban-services");
		expect(migrated.waste).toBeUndefined();
	});

	test("saves whose catalog lacks the waste buildings gain them, the sorting plant included", () => {
		let fresh = wastelessWorld();
		let buildings = Object.fromEntries(
			Object.entries(fresh.content.buildings).filter(([, type]) => type.category !== "waste"),
		);
		let save: WorldStateV64 = {
			...fresh,
			version: 64,
			content: { ...fresh.content, buildings },
		};

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(migrated.content.buildings.wasteDepot).toEqual(fresh.content.buildings.wasteDepot);
		expect(migrated.content.buildings.recyclingPlant).toEqual(
			fresh.content.buildings.recyclingPlant,
		);
	});

	test("a version 67 save keeps spending its land premiums on anything, with empty funds opened", () => {
		let fresh = createSmallWorld({
			settings: { ...DEFAULT_SETTINGS, wasteTolerance: "everyone", streetLitter: "off" },
		}).snapshot();
		let { landIncome: _landIncome, ...settings } = fresh.config.settings;
		let accounts = Object.fromEntries(
			Object.entries(fresh.accounts).filter(([id]) => !id.endsWith(":capital")),
		);
		let save: WorldStateV67 = {
			...fresh,
			version: 67,
			config: { ...fresh.config, settings },
			accounts,
		};

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...settings,
					landIncome: "spendable",
					truckWear: "off",
					wageLevel: "city",
					wasteTolerance: "everyone",
					streetLitter: "off",
					traffic: "light",
				},
			},
		});
	});

	test("a version 68 save keeps its roads wearing without the waste trucks", () => {
		let fresh = createSmallWorld({
			settings: { ...DEFAULT_SETTINGS, wasteTolerance: "everyone", streetLitter: "off" },
		}).snapshot();
		let { truckWear: _truckWear, ...settings } = fresh.config.settings;
		let save: WorldStateV68 = { ...fresh, version: 68, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...settings,
					truckWear: "off",
					wageLevel: "city",
					wasteTolerance: "everyone",
					streetLitter: "off",
					traffic: "light",
				},
			},
		});
	});

	test("saves from before commutes were judged keep playing without them", () => {
		let fresh = wastelessWorld();
		let { commuteOpinion: _commuteOpinion, ...settings } = fresh.config.settings;
		let save: WorldStateV66 = { ...fresh, version: 66, config: { ...fresh.config, settings } };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(migrated.config.settings.commuteOpinion).toBe("ignored");
	});

	test("saves from before business ownership pay residents four fifths of dividends", () => {
		let fresh = wastelessWorld();
		let { ownership: _ownership, ...settings } = fresh.config.settings;
		let save: WorldStateV59 = { ...fresh, version: 59, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: { ...settings, ownership: "residents", arrivals: "city-mix", sanitation: "off" },
			},
		});
	});

	test("saves from before housing tenure charge every home its full rent", () => {
		let fresh = wastelessWorld();
		let { tenure: _tenure, ...settings } = fresh.config.settings;
		let save: WorldStateV58 = { ...fresh, version: 58, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...settings,
					tenure: "everyone-rents",
					ownership: "residents",
					arrivals: "city-mix",
					sanitation: "off",
				},
			},
		});
	});

	test("saves from before regional shopping buy everything from the city's businesses", () => {
		let fresh = wastelessWorld();
		let { shopping: _shopping, ...settings } = fresh.config.settings;
		let save: WorldStateV55 = { ...fresh, version: 55, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...settings,
					shopping: "anywhere",
					tenure: "everyone-rents",
					ownership: "residents",
					arrivals: "city-mix",
					sanitation: "off",
				},
			},
		});
	});

	test("a version 53 save keeps its residents having children at the higher rates", () => {
		let fresh = wastelessWorld();
		let { fertility: _fertility, ...settings } = fresh.config.settings;
		let save: WorldStateV53 = { ...fresh, version: 53, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...settings,
					fertility: "high",
					shopping: "anywhere",
					tenure: "everyone-rents",
					ownership: "residents",
					arrivals: "city-mix",
					sanitation: "off",
				},
			},
		});
	});

	test("saves from before pensions pay none", () => {
		let fresh = wastelessWorld();
		let { pensions: _pensions, ...settings } = fresh.config.settings;
		let save: WorldStateV52 = { ...fresh, version: 52, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...settings,
					pensions: "none",
					fertility: "high",
					shopping: "anywhere",
					tenure: "everyone-rents",
					ownership: "residents",
					arrivals: "city-mix",
					sanitation: "off",
				},
			},
		});
	});

	test("a version 51 save keeps cars and freight on free fuel", () => {
		let fresh = wastelessWorld();
		let { vehicleFuel: _vehicleFuel, pensions: _pensions, ...settings } = fresh.config.settings;
		let save: WorldStateV51 = { ...fresh, version: 51, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...settings,
					vehicleFuel: "free",
					landIncome: "spendable",
					pensions: "none",
					fertility: "high",
					shopping: "anywhere",
					tenure: "everyone-rents",
					ownership: "residents",
					arrivals: "city-mix",
					sanitation: "off",
				},
			},
		});
	});

	test("a version 50 save keeps the world oil price steady", () => {
		let fresh = wastelessWorld();
		let { oilMarket: _oilMarket, vehicleFuel: _vehicleFuel, ...settings } = fresh.config.settings;
		let save: WorldStateV50 = { ...fresh, version: 50, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...settings,
					oilMarket: "steady",
					vehicleFuel: "free",
					landIncome: "spendable",
					pensions: "none",
					fertility: "high",
					shopping: "anywhere",
					tenure: "everyone-rents",
					ownership: "residents",
					arrivals: "city-mix",
					sanitation: "off",
				},
			},
		});
	});

	test("a version 49 save keeps its students at home, and the nation pays for universities", () => {
		let fresh = wastelessWorld();
		let {
			studentMigration: _studentMigration,
			universityFunding: _universityFunding,
			...settings
		} = fresh.config.settings;
		let save: WorldStateV49 = { ...fresh, version: 49, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...settings,
					studentMigration: "ignored",
					universityFunding: "nation",
					oilMarket: "steady",
					vehicleFuel: "free",
					landIncome: "spendable",
					pensions: "none",
					fertility: "high",
					shopping: "anywhere",
					tenure: "everyone-rents",
					ownership: "residents",
					arrivals: "city-mix",
					sanitation: "off",
				},
			},
		});
	});

	test("a version 46 save keeps rents at their level however many homes stand empty", () => {
		let fresh = wastelessWorld();
		let {
			cityLimits: _limits,
			landPurchase: _purchase,
			mapSize: _size,
			vacancyRents: _vacancyRents,
			...settings
		} = fresh.config.settings;
		let save: WorldStateV46 = { ...fresh, version: 46, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: { ...fresh.config, settings: { ...settings, vacancyRents: "hold", ...OPEN_MAP } },
		});
	});

	test("a version 45 save keeps paying every job the same wage", () => {
		let fresh = wastelessWorld();
		let {
			cityLimits: _limits,
			landPurchase: _purchase,
			mapSize: _size,
			wages: _wages,
			vacancyRents: _vacancyRents,
			...settings
		} = fresh.config.settings;
		let save: WorldStateV45 = { ...fresh, version: 45, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: { ...settings, wages: "flat", vacancyRents: "hold", ...OPEN_MAP },
			},
		});
	});

	test("a version 1 save resumes with rent per m², spending from income and heights in metres", () => {
		let v2 = versionTwoSave();
		let { rentPerSquareMeter: _price, ...prices } = v2.config.prices;
		let legacy: WorldStateV1 = {
			...v2,
			version: 1,
			config: { ...v2.config, prices: { ...prices, rent: 260, consumption: 420 } },
		};

		let migrated = migrateState(JSON.parse(JSON.stringify(legacy)) as WorldStateV1);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(migrated.config.roadMaxClimb).toBe(2);
		expect(migrated.config.reclaimedWaterDepth).toBe(4);
		expect(migrated.config.prices).not.toHaveProperty("rent");
		expect(migrated.config.prices).not.toHaveProperty("consumption");
		expect(migrated.config.prices.rentPerSquareMeter).toBe(9);
		expect(migrated.config.elevationStep).toBe(2);
		expect(migrated.config.prices.earthworks).toBeGreaterThan(0);
	});

	test("a version 2 save rescales elevation into metres and turns edge water into sea", () => {
		let save = versionTwoSave();
		let terrain = new TileLayer(6, 4);
		let elevation = new TileLayer(6, 4);
		for (let y = 0; y < 4; y++) {
			terrain.set({ x: 5, y }, TERRAIN.water);
			elevation.set({ x: 5, y }, 40);
			elevation.set({ x: 0, y }, 255);
		}
		terrain.set({ x: 4, y: 1 }, TERRAIN.water);
		terrain.set({ x: 2, y: 2 }, TERRAIN.water);
		elevation.set({ x: 2, y: 2 }, 51);
		save = {
			...save,
			layers: { ...save.layers, terrain: terrain.toJSON(), elevation: elevation.toJSON() },
		};

		let migrated = TileLayer.fromJSON(migrateState(save).layers.elevation);

		expect(migrated.get({ x: 5, y: 0 })).toBe(0);
		expect(migrated.get({ x: 4, y: 1 })).toBe(0);
		expect(migrated.get({ x: 0, y: 0 }) * 2).toBe(36);
		expect(migrated.get({ x: 1, y: 0 }) * 2).toBe(4);
		expect(migrated.get({ x: 2, y: 2 }) * 2).toBe(10);
	});

	test("a migrated save resumes and runs like any other", () => {
		let first = Simulation.restore(versionTwoSave(), { trackChanges: false });
		let second = Simulation.restore(versionTwoSave(), { trackChanges: false });

		first.advanceTo(6 * MONTH);
		second.advanceTo(6 * MONTH);

		expect(first.snapshot().version).toBe(CURRENT_VERSION);
		expect(JSON.stringify(first.snapshot())).toBe(JSON.stringify(second.snapshot()));
	});

	test("a version 3 save takes the default road climb and reclaimed water depth", () => {
		let fresh = createSmallWorld(
			{ settings: LOCAL_TAXES },
			{ scenario: WITHOUT_REGION },
		).snapshot();
		let current = legacy(fresh);
		let { roadMaxClimb: _climb, reclaimedWaterDepth: _depth, ...config } = current.config;
		let { populationFlows: _flows, ...older } = inUnits(current);
		let save: WorldStateV3 = { ...older, version: 3, config };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(migrated.populationFlows).toEqual({ current: {}, previous: {} });
		expect(migrated.config).toEqual({
			...fresh.config,
			settings: {
				...PRESETS.sandbox,
				generationFuel: "free",
				streetsOpinion: "ignored",
				missingServices: "light",
				exposureCare: "ignored",
				wages: "flat",
				vacancyRents: "hold",
				cityLimits: "open",
				studentMigration: "ignored",
				oilMarket: "steady",
				vehicleFuel: "free",
				landIncome: "spendable",
				pensions: "none",
				fertility: "high",
				shopping: "anywhere",
				tenure: "everyone-rents",
				ownership: "residents",
				arrivals: "city-mix",
				sanitation: "off",
				transitRiders: "drivers",
				truckWear: "off",
				wageLevel: "city",
				wasteTolerance: "everyone",
				propertyTax: "none",
				landValuation: "list-rent",
				streetLitter: "off",
				traffic: "light",
				landPurchase: "full",
				mapSize: "classic",
			},
		});
		expect(migrated.layers).toEqual(fresh.layers);
		expect(migrated.accounts).toEqual(current.accounts);
	});

	test("a version 9 save gives every government no policies in force", () => {
		let fresh = createSmallWorld(
			{ settings: LOCAL_TAXES },
			{ scenario: WITHOUT_REGION },
		).snapshot();
		let current = legacy(fresh);
		let governments = Object.fromEntries(
			Object.entries(current.governments).map(([id, { policies: _policies, ...government }]) => [
				id,
				government,
			]),
		);
		let save: WorldStateV9 = { ...current, version: 9, governments };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(unroaded(migrated)).toEqual(unroaded(evenGroundwater(byDecree(fresh))));
	});

	test("a version 10 save's meter readings become the month being measured", () => {
		let sim = createSmallWorld({ settings: LOCAL_TAXES }, { trackChanges: false });
		layoutStarterCity(sim);
		sim.advanceTo(10 * DAY);
		let state = sim.snapshot();

		let migrated = migrateState(legacy(state));

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(migrated.meter.current).toEqual(state.meter.current);
		expect(migrated.meter.closed).toEqual({ ...emptyMeter(), month: 0 });
	});

	test("a version 8 save plays by the Sandbox preset and keeps everything else", () => {
		let fresh = createSmallWorld(
			{ settings: LOCAL_TAXES },
			{ scenario: WITHOUT_REGION },
		).snapshot();
		let current = legacy(fresh);
		let { settings: _settings, ...config } = current.config;
		let save: WorldStateV8 = { ...current, version: 8, config };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(migrated.config).toEqual({
			...fresh.config,
			settings: {
				...PRESETS.sandbox,
				generationFuel: "free",
				streetsOpinion: "ignored",
				missingServices: "light",
				exposureCare: "ignored",
				wages: "flat",
				vacancyRents: "hold",
				cityLimits: "open",
				studentMigration: "ignored",
				oilMarket: "steady",
				vehicleFuel: "free",
				landIncome: "spendable",
				pensions: "none",
				fertility: "high",
				shopping: "anywhere",
				tenure: "everyone-rents",
				ownership: "residents",
				arrivals: "city-mix",
				sanitation: "off",
				transitRiders: "drivers",
				truckWear: "off",
				wageLevel: "city",
				wasteTolerance: "everyone",
				propertyTax: "none",
				landValuation: "list-rent",
				streetLitter: "off",
				traffic: "light",
				landPurchase: "full",
				mapSize: "classic",
			},
		});
		expect(migrated.weather.rainfallAnomaly).toBe(0);
		expect({ ...unroaded(migrated), config: null, weather: null }).toEqual({
			...unroaded(evenGroundwater(fresh)),
			config: null,
			weather: null,
		});
	});

	test("a new world keeps the settings it was founded with", () => {
		let settings = { ...PRESETS.relaxed, busOperation: "contracted" as const };
		let simulation = Simulation.create({ seed: "settings", settings }, { trackChanges: false });
		simulation.advance(24);

		let restored = Simulation.restore(simulation.snapshot());

		expect(simulation.snapshot().config.settings).toEqual(settings);
		expect(restored.snapshot().config.settings).toEqual(settings);
		expect(Simulation.create({}).snapshot().config.settings).toEqual(PRESETS.realistic);
	});

	test("a version 7 save starts an empty history with the default length", () => {
		let fresh = createSmallWorld(
			{ settings: LOCAL_TAXES },
			{ scenario: WITHOUT_REGION },
		).snapshot();
		let current = legacy(fresh);
		let { historyMonths: _months, ...config } = current.config;
		let { history: _history, ...older } = current;
		let save: WorldStateV7 = { ...older, version: 7, config };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(migrated.config).toEqual({
			...fresh.config,
			settings: {
				...PRESETS.sandbox,
				generationFuel: "free",
				streetsOpinion: "ignored",
				missingServices: "light",
				exposureCare: "ignored",
				wages: "flat",
				vacancyRents: "hold",
				cityLimits: "open",
				studentMigration: "ignored",
				oilMarket: "steady",
				vehicleFuel: "free",
				landIncome: "spendable",
				pensions: "none",
				fertility: "high",
				shopping: "anywhere",
				tenure: "everyone-rents",
				ownership: "residents",
				arrivals: "city-mix",
				sanitation: "off",
				transitRiders: "drivers",
				truckWear: "off",
				wageLevel: "city",
				wasteTolerance: "everyone",
				propertyTax: "none",
				landValuation: "list-rent",
				streetLitter: "off",
				traffic: "light",
				landPurchase: "full",
				mapSize: "classic",
			},
		});
		expect(migrated.history).toEqual([]);
	});

	test("a version 6 save takes the default migration settings, regional labour and service prices", () => {
		let fresh = createSmallWorld(
			{ settings: LOCAL_TAXES },
			{ scenario: WITHOUT_REGION },
		).snapshot();
		let current = legacy(fresh);
		let { migration: _migration, connections, prices, ...config } = current.config;
		let { regionalLabor: _labor, ...links } = connections;
		let {
			schoolShortfall: _school,
			healthcareShortfall: _care,
			recreationValue: _parks,
			...older
		} = prices;
		let { inboundCommuters: _inbound, ...stats } = current.stats;
		let save: WorldStateV6 = {
			...current,
			version: 6,
			config: { ...config, connections: links, prices: older },
			stats,
		};

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(migrated.config).toEqual({
			...fresh.config,
			settings: {
				...PRESETS.sandbox,
				generationFuel: "free",
				streetsOpinion: "ignored",
				missingServices: "light",
				exposureCare: "ignored",
				wages: "flat",
				vacancyRents: "hold",
				cityLimits: "open",
				studentMigration: "ignored",
				oilMarket: "steady",
				vehicleFuel: "free",
				landIncome: "spendable",
				pensions: "none",
				fertility: "high",
				shopping: "anywhere",
				tenure: "everyone-rents",
				ownership: "residents",
				arrivals: "city-mix",
				sanitation: "off",
				transitRiders: "drivers",
				truckWear: "off",
				wageLevel: "city",
				wasteTolerance: "everyone",
				propertyTax: "none",
				landValuation: "list-rent",
				streetLitter: "off",
				traffic: "light",
				landPurchase: "full",
				mapSize: "classic",
			},
		});
		expect(migrated.stats.inboundCommuters).toBe(0);
	});

	test("a version 5 save keeps its money in whole centavos, each amount rounded half to even", () => {
		let fresh = createSmallWorld(
			{ settings: LOCAL_TAXES },
			{ scenario: WITHOUT_REGION },
		).snapshot();
		let current = legacy(fresh);
		let treasury = "a-g-ar-caba";
		let save: WorldStateV5 = {
			...current,
			version: 5,
			accounts: {
				...current.accounts,
				[treasury]: {
					...(current.accounts[treasury] ?? { id: treasury, name: "", unbounded: false }),
					balance: 1_234.565,
				},
			},
			ledger: { current: { [treasury]: { rent: 10.125, wages: -0.004 } }, previous: {} },
		};

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(migrated.accounts[treasury]?.balance).toBe(123_456);
		expect(migrated.ledger.current[treasury]).toEqual({ rent: 1_012, wages: 0 });
		for (let account of Object.values(migrated.accounts)) {
			expect(Number.isSafeInteger(account.balance)).toBe(true);
		}
	});

	test("a version 13 save draws the month under way as a founding does", () => {
		let fresh = createSmallWorld(
			{ settings: LOCAL_TAXES },
			{ scenario: WITHOUT_REGION },
		).snapshot();
		let { weather: _weather, ...rest } = asV17(fresh);
		let { climate: _climate, ...config } = fresh.config;
		let { climate: _stream, ...random } = fresh.random;
		let save: WorldStateV13 = { ...rest, version: 13, config, random };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(unroaded(migrated)).toEqual(unroaded(evenGroundwater(byDecree(fresh))));
	});

	test("a version 15 save plays by the core content", () => {
		let fresh = createSmallWorld(
			{ settings: LOCAL_TAXES },
			{ scenario: WITHOUT_REGION },
		).snapshot();
		let { content: _content, ...rest } = asV17(fresh);
		let save: WorldStateV15 = { ...rest, version: 15 };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(unroaded(migrated)).toEqual(unroaded(evenGroundwater(byDecree(fresh))));
	});

	test("a save keeps the content it was founded with, whatever the core pack becomes", () => {
		let save = createSmallWorld({ settings: LOCAL_TAXES }, { scenario: WITHOUT_REGION }).snapshot();
		let house = save.content.buildings.house;
		if (house === undefined) throw new Error("The core content lost its house");
		house.capabilities.housing = 99;

		let restored = Simulation.restore(save);

		expect(restored.world.content.buildings.house?.capabilities.housing).toBe(99);
		expect(capabilitiesOf({ type: "house" }, restored.world.content).housing).toBe(99);
		expect(Object.isFrozen(restored.world.content.buildings.house)).toBe(true);
		expect(restored.snapshot().content).toEqual(save.content);
	});

	test("a version 14 save keeps the player collecting every tax and the others none", () => {
		let fresh = createSmallWorld(
			{ settings: LOCAL_TAXES },
			{ scenario: WITHOUT_REGION },
		).snapshot();
		let governments = Object.fromEntries(
			Object.entries(fresh.governments).map(([id, { levies: _levies, ...government }]) => [
				id,
				government,
			]),
		);
		let save: WorldStateV14 = { ...asV17(fresh), version: 14, governments };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		for (let [id, government] of Object.entries(migrated.governments)) {
			let player = id === fresh.player.government;
			expect(government.levies).toEqual(player ? ["income", "business"] : []);
		}
	});

	test("a version 35 save drops accounts that counted construction, to record them afresh", () => {
		let sim = createSmallWorld({ settings: WASTELESS }, { trackChanges: false });
		sim.advanceTo(MONTH + 1);
		let fresh = sim.snapshot();
		let fiscal = Object.fromEntries(
			Object.entries(fresh.governance.fiscal).map(
				([id, { capital: _capital, deficitMonths: _deficitMonths, ...record }]) => [id, record],
			),
		);
		let save: WorldStateV35 = {
			...fresh,
			version: 35,
			governance: { ...fresh.governance, fiscal },
		};

		expect(migrateState(save)).toEqual({
			...unpressured(fresh),
			governance: { ...fresh.governance, fiscal: {} },
		});
	});

	test("a version 34 save records no government's accounts until a month closes", () => {
		let fresh = wastelessWorld();
		let { fiscal: _fiscal, ...governance } = fresh.governance;
		let save: WorldStateV34 = { ...fresh, version: 34, governance };

		expect(migrateState(save)).toEqual(unpressured(fresh));
	});

	test("a version 44 save keeps care need untouched by dirty air and noise", () => {
		let fresh = wastelessWorld();
		let {
			cityLimits: _limits,
			landPurchase: _purchase,
			mapSize: _size,
			exposureCare: _exposure,
			wages: _wages,
			...settings
		} = fresh.config.settings;
		let save: WorldStateV44 = { ...fresh, version: 44, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...settings,
					exposureCare: "ignored",
					wages: "flat",
					vacancyRents: "hold",
					...OPEN_MAP,
				},
			},
		});
	});

	test("a version 43 save keeps a town without schools or care barely slowed", () => {
		let fresh = wastelessWorld();
		let {
			missingServices: _services,
			exposureCare: _exposure,
			wages: _wages,
			vacancyRents: _vacancyRents,
			cityLimits: _limits,
			landPurchase: _purchase,
			mapSize: _size,
			...settings
		} = fresh.config.settings;
		let save: WorldStateV43 = { ...fresh, version: 43, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...settings,
					missingServices: "light",
					exposureCare: "ignored",
					wages: "flat",
					vacancyRents: "hold",
					cityLimits: "open",
					studentMigration: "ignored",
					oilMarket: "steady",
					vehicleFuel: "free",
					landIncome: "spendable",
					pensions: "none",
					fertility: "high",
					shopping: "anywhere",
					tenure: "everyone-rents",
					ownership: "residents",
					arrivals: "city-mix",
					sanitation: "off",
					landPurchase: "full",
					mapSize: "classic",
				},
			},
		});
	});

	test("a version 42 save keeps approval judged without the streets", () => {
		let fresh = wastelessWorld();
		let {
			streetsOpinion: _streets,
			missingServices: _services,
			...settings
		} = fresh.config.settings;
		let save: WorldStateV42 = { ...fresh, version: 42, config: { ...fresh.config, settings } };

		expect(migrateState(save)).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...settings,
					streetsOpinion: "ignored",
					missingServices: "light",
					exposureCare: "ignored",
					wages: "flat",
					vacancyRents: "hold",
					cityLimits: "open",
					studentMigration: "ignored",
					oilMarket: "steady",
					vehicleFuel: "free",
					landIncome: "spendable",
					pensions: "none",
					fertility: "high",
					shopping: "anywhere",
					tenure: "everyone-rents",
					ownership: "residents",
					arrivals: "city-mix",
					sanitation: "off",
					landPurchase: "full",
					mapSize: "classic",
				},
			},
		});
	});

	test("a version 41 save keeps the road wear it was played with, and off stays off", () => {
		let fresh = wastelessWorld();
		let save: WorldStateV41 = { ...fresh, version: 41 };
		let migrated = migrateState(save);
		expect(migrated.config.settings.wear).toBe("original");
		expect(migrated).toEqual({
			...fresh,
			config: {
				...fresh.config,
				settings: {
					...fresh.config.settings,
					wear: "original",
					streetsOpinion: "ignored",
					missingServices: "light",
					exposureCare: "ignored",
					wages: "flat",
					vacancyRents: "hold",
					cityLimits: "open",
					studentMigration: "ignored",
					oilMarket: "steady",
					vehicleFuel: "free",
					landIncome: "spendable",
					pensions: "none",
					fertility: "high",
					shopping: "anywhere",
					tenure: "everyone-rents",
					ownership: "residents",
					arrivals: "city-mix",
					sanitation: "off",
					landPurchase: "full",
					mapSize: "classic",
				},
			},
		});

		let still = { ...fresh.config.settings, wear: "off" as const };
		let off: WorldStateV41 = {
			...fresh,
			version: 41,
			config: { ...fresh.config, settings: still },
		};
		expect(migrateState(off).config.settings.wear).toBe("off");
	});

	test("a version 38 save keeps housing pressure off, so rents move nobody", () => {
		let fresh = wastelessWorld();
		let { housingPressure: _pressure, ...settings } = fresh.config.settings;
		let save: WorldStateV38 = { ...fresh, version: 38, config: { ...fresh.config, settings } };

		let migrated = migrateState(save);

		expect(migrated.config.settings.housingPressure).toBe("off");
		expect(migrated).toEqual(unpressured(fresh));
	});

	test("a version 40 save keeps generators on free fuel, so its accounts carry no fuel bill", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let fresh = sim.snapshot();
		let { generationFuel: _fuel, ...settings } = fresh.config.settings;
		let save: WorldStateV40 = { ...fresh, version: 40, config: { ...fresh.config, settings } };

		let restored = Simulation.restore(save, { trackChanges: false });
		restored.advanceTo(MONTH);

		expect(restored.world.data.config.settings.generationFuel).toBe("free");
		let owner = restored.world.data.governments[restored.world.data.player.government]?.account;
		expect(Object.values(restored.world.data.meter.closed.dieselLitres ?? {})).not.toEqual([]);
		expect(restored.world.data.ledger.previous[owner ?? ""]?.["generation-fuel"]).toBeUndefined();
	});

	test("a version 37 save names no neighbourhoods until the month turns", () => {
		let fresh = wastelessWorld();
		let { neighbourhoods: _neighbourhoods, ...rest } = fresh;
		let save: WorldStateV37 = { ...rest, version: 37 };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(migrated).toEqual(unpressured(fresh));
	});

	test("a version 39 save keeps its clinics as health posts and gains the hospital modules", () => {
		let fresh = wastelessWorld();
		let { healthCentre: _centre, ward: _ward, ...buildings } = fresh.content.buildings;
		let clinic = { ...buildings.clinic, capabilities: { jobs: 14, healthcare: 600 } };
		let content = { ...fresh.content, buildings: { ...buildings, clinic } };
		let save: WorldStateV39 = { ...fresh, version: 39, content } as WorldStateV39;

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(migrated.content.buildings).toEqual(fresh.content.buildings);
	});

	test("a version 36 save plays on at a fixed pace, with its configured market", () => {
		let fresh = wastelessWorld();
		let settings = { ...fresh.config.settings, growthPace: "normal" as const };
		let { exportMarket: _exportMarket, ...rest } = fresh;
		let save: WorldStateV36 = { ...rest, version: 36, config: { ...fresh.config, settings } };

		let migrated = migrateState(save);

		expect(migrated.config.settings.growthPace).toBe("fixed");
		expect(migrated.exportMarket).toEqual({ jobs: fresh.config.connections.industrialMarket });
		expect(migrated).toEqual(unpressured(fresh));
	});

	test("a version 33 save keeps the opposition silent, its blocs ready to propose", () => {
		let fresh = wastelessWorld();
		let chambers = structuredClone(fresh.chambers);
		for (let chamber of Object.values(chambers)) {
			for (let bloc of chamber.blocs) delete bloc.proposes;
		}
		let save: WorldStateV33 = { ...fresh, version: 33, chambers };

		expect(migrateState(save)).toEqual(unopposed(fresh));
	});

	test("a version 32 save takes Buenos Aires's election calendar from its own date", () => {
		let fresh = wastelessWorld();
		let chambers = Object.fromEntries(
			Object.entries(fresh.chambers).map(([id, { elections: _elections, ...chamber }]) => [
				id,
				chamber,
			]),
		);
		let save: WorldStateV32 = { ...fresh, version: 32, chambers };

		expect(migrateState(save)).toEqual(unopposed(fresh));
	});

	test("a version 31 save gives its bills their sessions and its chamber emergency support", () => {
		let sim = createSmallWorld({ settings: WASTELESS }, { trackChanges: false });
		let submitted = sim.submit({
			type: "set-tax-rate",
			actor: "g-ar-caba",
			tax: "business",
			rate: 0.06,
		});
		if (isFailure(submitted)) throw submitted.error;
		let fresh = sim.snapshot();
		let bills = Object.fromEntries(
			Object.entries(fresh.bills).map(([id, { votesAt: _votesAt, ...bill }]) => [id, bill]),
		);
		let chambers = structuredClone(fresh.chambers);
		for (let chamber of Object.values(chambers)) {
			for (let bloc of chamber.blocs) delete bloc.emergencySupport;
		}
		let save: WorldStateV31 = { ...fresh, version: 31, bills, chambers };

		expect(migrateState(save)).toEqual(unopposed(fresh));
	});

	test("a version 29 save keeps applying every command at once, with no chamber", () => {
		let fresh = wastelessWorld();
		let { chambers: _chambers, bills: _bills, ...rest } = fresh;
		let save: WorldStateV29 = { ...rest, version: 29 };

		let migrated = migrateState(save);

		expect(migrated.config.settings.legislature).toBe("decree");
		expect(migrated).toEqual(byDecree(fresh));
	});

	test("a version 28 save starts with no floods on record", () => {
		let fresh = wastelessWorld();
		let { floods: _floods, ...rest } = fresh;
		let save: WorldStateV28 = { ...rest, version: 28 };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(migrated).toEqual(byDecree(fresh));
	});

	test("a version 30 save puts every zoned tile at its zone's lowest density tier", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);
		let fresh = sim.snapshot();
		let { density: _density, ...layers } = fresh.layers;
		let { densities: _densities, ...content } = fresh.content;
		let save: WorldStateV30 = { ...fresh, version: 30, layers, content };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(migrated.content.densities.map((tier) => tier.id)).toEqual([
			"low",
			"medium",
			"high",
			"skyscraper",
		]);
		let zoning = TileLayer.fromJSON(migrated.layers.zoning);
		let density = TileLayer.fromJSON(migrated.layers.density);
		let zoned = 0;
		for (let y = 0; y < zoning.height; y++) {
			for (let x = 0; x < zoning.width; x++) {
				if (zoning.get({ x, y }) === 0) continue;
				zoned += 1;
				expect(density.get({ x, y })).toBe(0);
			}
		}
		expect(zoned).toBeGreaterThan(0);
	});

	test("a version 27 save lays power and water under every road and serves the same day", () => {
		let settings = { ...LOCAL_TAXES, generationFuel: "free" as const };
		let sim = createSmallWorld({ settings }, { trackChanges: false });
		layoutStarterCity(sim);
		sim.advanceTo(MONTH);
		let { utilities: _utilities, ...rest } = sim.snapshot();
		let save: WorldStateV27 = { ...rest, version: 27 };

		let original = Simulation.restore(sim.snapshot(), { trackChanges: false });
		let migrated = Simulation.restore(save, { trackChanges: false });
		original.advanceTo(MONTH + DAY);
		migrated.advanceTo(MONTH + DAY);

		expect(migrated.snapshot().version).toBe(CURRENT_VERSION);
		let served = (state: WorldState) =>
			Object.values(state.buildings).map((building) => [building.id, building.service]);
		expect(served(migrated.snapshot())).toEqual(served(original.snapshot()));
		expect(migrated.snapshot().stats.electricity).toEqual(original.snapshot().stats.electricity);
	});

	test("a save from before internet and gas restores with both networks empty", () => {
		let sim = createSmallWorld({ settings: LOCAL_TAXES }, { trackChanges: false });
		layoutStarterCity(sim);
		let state = sim.snapshot();
		let { internet: _internet, gas: _gas, ...older } = state.utilities;
		let restored = Simulation.restore(
			{ ...state, utilities: older as WorldState["utilities"] },
			{ trackChanges: false },
		).snapshot();
		expect(restored.utilities.internet).toEqual(state.utilities.internet);
		expect(restored.utilities.gas.segments).toEqual({});
	});

	test("a version 23 save gets the soil a new world of the same seed would", () => {
		let fresh = wastelessWorld();
		let { soil: _soil, ...layers } = fresh.layers;
		let { soil: _stream, ...random } = fresh.random;
		let save: WorldStateV23 = { ...fresh, version: 23, layers, random };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(unlined(migrated)).toEqual(unlined(byDecree(fresh)));
	});

	test("a version 20 save starts its aquifers at their natural heads and its river flowing", () => {
		let fresh = createSmallWorld({ settings: WASTELESS }, { scenario: WITHOUT_REGION }).snapshot();
		let { aquifers: _aquifers, river: _river, aggregates: _aggregates, ...rest } = fresh;
		let save: WorldStateV20 = { ...rest, version: 20 };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(unlined(migrated)).toEqual(unlined(evenGroundwater(byDecree(fresh))));
	});

	test("a version 18 save starts with no rule decisions and no runs of months", () => {
		let fresh = createSmallWorld(
			{ settings: LOCAL_TAXES },
			{ scenario: WITHOUT_REGION },
		).snapshot();
		let { governance: _governance, ...rest } = fresh;
		let save: WorldStateV18 = { ...rest, version: 18 };

		expect(unlined(migrateState(save))).toEqual(unlined(evenGroundwater(byDecree(fresh))));
	});

	test("a version 26 save gets the scenario's deposits, full and as surveyed as it says", () => {
		let fresh = wastelessWorld();
		let { deposits: _deposits, ...rest } = fresh;
		let save: WorldStateV26 = { ...rest, version: 26 };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(unlined(migrated)).toEqual(unlined(byDecree(fresh)));
	});

	test("a version 25 save resumes with no approval and no expectations on record", () => {
		let fresh = wastelessWorld();
		let { opinion: _opinion, ...rest } = fresh;
		let save: WorldStateV25 = { ...rest, version: 25 };

		expect(unlined(migrateState(save))).toEqual(unlined(byDecree(fresh)));
	});

	test("a version 24 save resumes with no agreement proposed or in force", () => {
		let fresh = wastelessWorld();
		let { agreements: _agreements, ...rest } = fresh;
		let save: WorldStateV24 = { ...rest, version: 24 };

		expect(unlined(migrateState(save))).toEqual(unlined(byDecree(fresh)));
	});

	test("a version 22 save resumes with no city simulated around the playable one", () => {
		let fresh = createSmallWorld({ settings: WASTELESS }, { scenario: WITHOUT_REGION }).snapshot();
		let { aggregates: _aggregates, ...rest } = fresh;
		let save: WorldStateV22 = { ...rest, version: 22 };

		expect(unlined(migrateState(save))).toEqual(unlined(byDecree(fresh)));
	});

	test("a version 12 save starts with no loans and no revenue on record", () => {
		let fresh = createSmallWorld(
			{ settings: LOCAL_TAXES },
			{ scenario: WITHOUT_REGION },
		).snapshot();
		let { debt: _debt, ...rest } = asV17(fresh);
		let save: WorldStateV12 = { ...rest, version: 12 };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		expect(unroaded(migrated)).toEqual(unroaded(evenGroundwater(byDecree(fresh))));
	});

	test("a version 11 save gives its residents the qualification mix of their ages", () => {
		let current = createSmallWorld(
			{ settings: LOCAL_TAXES },
			{ scenario: WITHOUT_REGION },
		).snapshot();
		let population = Object.fromEntries(
			Object.entries(current.population).map(([id, { cohorts }]) => [
				id,
				{ cohorts: cohorts.map((_, index) => 100 * (index + 1)) },
			]),
		);
		let save: WorldStateV11 = { ...asV17(current), version: 11, population };

		let migrated = migrateState(save);

		expect(migrated.version).toBe(CURRENT_VERSION);
		for (let [id, { cohorts, qualified }] of Object.entries(migrated.population)) {
			expect(cohorts).toEqual(population[id]?.cohorts);
			expect(qualified).toEqual(seedQualified(cohorts, AGE_BANDS));
			expect(isConsistent(cohorts, qualified)).toBe(true);
		}
	});

	test("a current save is returned unchanged", () => {
		let state = createSmallWorld(
			{ settings: LOCAL_TAXES },
			{ scenario: WITHOUT_REGION },
		).snapshot();

		expect(migrateState(state)).toBe(state);
	});
});

describe("saves that lack what their version promises", () => {
	/** A city with a region around it, a month in, so the aggregate cities have run. */
	function regionalSave(): WorldState {
		let sim = createSmallWorld();
		sim.advanceTo(MONTH);
		return sim.snapshot();
	}

	test("a version 24 save without aggregate cities resumes and keeps running", () => {
		let { aggregates: _aggregates, ...rest } = regionalSave();
		let save = rest as WorldState;

		let started = startFromState(save, { trackChanges: false });
		if (isFailure(started)) return expect.fail(started.error.message);
		started.data.advance((2 * MONTH) / started.data.world.data.config.minutesPerTick);

		expect(started.data.world.data.aggregates).toBeDefined();
	});

	test("a version 24 save without soil gets the soil of its seed", () => {
		let full = regionalSave();
		let { soil: _soil, ...layers } = full.layers;
		let save = { ...full, layers } as WorldState;

		let started = startFromState(save, { trackChanges: false });
		if (isFailure(started)) return expect.fail(started.error.message);

		expect(started.data.snapshot().layers.soil).toEqual(full.layers.soil);
	});

	test("a save stored without the last exams resumes past the month's end", () => {
		let full = regionalSave();
		let { exams: _exams, ...education } = full.stats.education;
		let save = { ...full, stats: { ...full.stats, education } } as unknown as WorldState;

		let started = restoreState(save, { trackChanges: false });
		if (isFailure(started)) return expect.fail(started.error.message);
		started.data.advanceTo(3 * MONTH);

		expect(started.data.world.data.stats.education.exams).toBeDefined();
	});

	test("a save lacking any stat a new game starts with resumes past a year's end", () => {
		let full = regionalSave();
		let paths: Array<[string, string | null]> = [];
		for (let [key, value] of Object.entries(emptyStats())) {
			paths.push([key, null]);
			if (typeof value !== "object" || value === null) continue;
			for (let inner of Object.keys(value)) paths.push([key, inner]);
		}
		let failed: string[] = [];
		for (let [key, inner] of paths) {
			let save = structuredClone(full) as unknown as {
				stats: Record<string, Record<string, unknown>>;
			};
			if (inner === null) delete save.stats[key];
			else if (save.stats[key] !== undefined) delete save.stats[key][inner];
			let started = restoreState(save as unknown as WorldState, { trackChanges: false });
			if (isFailure(started)) {
				failed.push(`${key}.${inner}: ${started.error.message}`);
				continue;
			}
			try {
				started.data.advanceTo(YEAR + MONTH);
			} catch (error) {
				failed.push(`${key}.${inner}: ${String(error)}`);
			}
		}

		expect(failed).toEqual([]);
	}, 600_000);

	test("a save whose buildings are not buildings is refused before its first tick", () => {
		let full = regionalSave();
		let notBuildings = { ...full, buildings: "broken" } as unknown as WorldState;
		let badBuilding = {
			...full,
			buildings: { ...full.buildings, "b-1": { id: "b-1", type: "house" } },
		} as unknown as WorldState;

		let first = startFromState(notBuildings, { trackChanges: false });
		let second = startFromState(badBuilding, { trackChanges: false });

		expect(isFailure(first) && first.error.invariant).toBe("shape");
		expect(isFailure(first) && first.error.message).toContain("buildings");
		expect(isFailure(second) && second.error.message).toContain("buildings.b-1.x");
	});

	test("a save without its buildings is refused as the wrong shape", () => {
		let { buildings: _buildings, ...rest } = regionalSave();

		let started = startFromState(rest as WorldState, { trackChanges: false });

		expect(isFailure(started) && started.error.invariant).toBe("shape");
		expect(isFailure(started) && started.error.message).toContain("buildings");
	});
});
