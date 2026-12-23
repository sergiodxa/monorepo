/**
 * Tests for the well-run player: it serves the residents it has, keeps a year of upkeep in the
 * treasury, and grows the city past where the static grid town stops.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { StepRejection } from "~/app/services/simulation/opening";
import type { GameSettings } from "~/app/services/simulation/settings";

import { DAY, MONTH } from "~/app/services/simulation/calendar";
import { BUILDING_TYPES, ROAD, ZONE } from "~/app/services/simulation/catalog";
import { BUENOS_AIRES_CLIMATE } from "~/app/services/simulation/climate";
import { levelFor } from "~/app/services/simulation/elevation";
import { Simulation } from "~/app/services/simulation/engine";
import { buildRoad, starterLayout } from "~/app/services/simulation/layouts";
import { layoutGridCity } from "~/app/services/simulation/opening";
import { DEFAULT_SETTINGS } from "~/app/services/simulation/settings";
import { unseweredStreets } from "~/app/services/simulation/sewerage";
import { firmWaterShare } from "~/app/services/simulation/water-sources";
import { DEFAULT_CONFIG } from "~/app/services/simulation/world";

import type { WellRunOptions } from "./player";

import {
	addWaterSource,
	contractCovering,
	contractPays,
	cutSideLinks,
	placeWithStreets,
	playMonth,
	playMonths,
	sewerCity,
	worksCovering,
	zoneMore,
} from "./player";

/**
 * The grid town every test starts from, played for `months` by the well-run player, its land
 * premiums spendable so a test reads the player's choices rather than a small town's deficit.
 */
function played(
	months: number,
	options: WellRunOptions = {},
	settings: Partial<GameSettings> = {},
) {
	let sim = Simulation.create(
		{
			seed: "well-run",
			settings: { ...DEFAULT_CONFIG.settings, landIncome: "spendable", ...settings },
		},
		{ trackChanges: false },
	);
	layoutGridCity(sim);
	let rejections = playMonths(sim, months, options);
	let world = sim.world;
	let account = world.data.governments[world.data.player.government]?.account ?? "";
	let owned = [...world.buildings()].filter((building) => building.owner === account);
	return { sim, world, account, owned, rejections };
}

test("the player opens a school and a clinic for the residents the grid town houses", () => {
	let { owned } = played(24);
	expect(owned.some((building) => building.type === "school")).toBe(true);
	expect(owned.some((building) => building.type === "clinic")).toBe(true);
}, 60_000);

test("the player keeps the treasury above zero while it builds", () => {
	let { world, account } = played(24);
	expect(world.balance(account)).toBeGreaterThan(0);
}, 60_000);

test("the player zones more blocks than the grid town started with", () => {
	let start = Simulation.create({ seed: "well-run" }, { trackChanges: false });
	layoutGridCity(start);
	let zonedAt = (sim: Simulation) => {
		let count = 0;
		let { zoning } = sim.world.layers;
		for (let y = 0; y < zoning.height; y++) {
			for (let x = 0; x < zoning.width; x++) if (zoning.get({ x, y }) !== 0) count++;
		}
		return count;
	};
	let { sim } = played(36);
	expect(zonedAt(sim)).toBeGreaterThan(zonedAt(start));
}, 60_000);

test("the player relays a full water main as a trunk main", () => {
	let sim = Simulation.create({ seed: "well-run" }, { trackChanges: false });
	layoutGridCity(sim);
	sim.advanceTo(sim.world.data.time + 7 * DAY);
	let segments = sim.world.data.utilities.water.segments;
	let [id] = Object.keys(segments).filter(
		(key) => segments[key]?.owner === sim.world.data.player.government,
	);
	expect(id).toBeDefined();
	let full = id ?? "";
	sim.world.report("utilities", [
		{
			utility: "water",
			solved: 1,
			components: [
				{
					network: 0,
					regional: true,
					produced: 0,
					rated: 0,
					imported: 0,
					importCapacity: 0,
					demand: 0,
					served: 1,
					losses: 0,
					full: [full],
					relay: "trunk-main",
					bridges: [],
				},
			],
		},
	]);
	expect(playMonth(sim).filter((refused) => refused.step.startsWith("relay"))).toEqual([]);
	expect(sim.world.data.utilities.water.segments[full]?.design).toBe("trunk-main");
}, 60_000);

test("the well-run player keeps the city solvent for ten years with full primary care", () => {
	let sim = Simulation.create(
		{ seed: "well-run", settings: { ...DEFAULT_SETTINGS, landIncome: "spendable" } },
		{ trackChanges: false },
	);
	layoutGridCity(sim, { columns: 4, rows: 2, services: true });
	let account = sim.world.data.governments[sim.world.data.player.government]?.account ?? "";
	for (let year = 0; year < 10; year++) {
		playMonths(sim, 12);
		let primary = sim.world.data.stats.healthcare.byKind?.primary;

		expect(sim.world.balance(account)).toBeGreaterThan(0);
		expect(primary?.treated).toBe(primary?.need);
		expect(idleSupplies(sim), `year ${year + 1}`).toEqual([]);
	}
}, 300_000);

test("a well-run default game keeps growing, every source feeding the city", () => {
	let sim = Simulation.create(
		{
			seed: "growth",
			width: 512,
			height: 384,
			settings: { ...DEFAULT_CONFIG.settings, growthPace: "normal" },
		},
		{ trackChanges: false },
	);
	layoutGridCity(sim);
	for (let year = 1; year <= GROWTH_FLOOR_YEAR; year++) {
		playMonths(sim, 12);
		expect(idleSupplies(sim), `year ${year}`).toEqual([]);
	}

	expect(sim.world.data.stats.population).toBeGreaterThan(GROWTH_FLOOR);
}, 60_000);

/**
 * The year the growth guard reads the city's residents: a water supply cut off from the city
 * holds it near 2,550 from the fifth year on, while a healthy one keeps climbing.
 */
const GROWTH_FLOOR_YEAR = 6;

/** Residents a well-run default game passes by its sixth year: 85% of the 3,524 it reaches. */
const GROWTH_FLOOR = 3_000;

/**
 * Each utility network that produces and serves nobody, named by utility and network: a source
 * cut off from the city it was built for.
 */
function idleSupplies(sim: Simulation): string[] {
	return sim.world.diagnostics.utilities.flatMap((report) =>
		report.components
			.filter((component) => component.produced > 0 && component.demand === 0)
			.map((component) => `${report.utility} ${component.network}`),
	);
}

test("a player told to skip services opens no school or clinic", () => {
	let { owned } = played(24, { services: false }, { opposition: "silent" });
	expect(owned.some((building) => building.type === "school")).toBe(false);
	expect(owned.some((building) => building.type === "clinic")).toBe(false);
}, 60_000);

/** How many tiles of the map carry each density tier. */
function tilesByTier(sim: Simulation): Record<number, number> {
	let counts: Record<number, number> = {};
	for (let { value } of sim.world.layers.density.nonFill())
		counts[value] = (counts[value] ?? 0) + 1;
	return counts;
}

test("a city past 3,000 residents gets its new blocks at medium density", () => {
	let sim = Simulation.create({ seed: "well-run" }, { trackChanges: false });
	layoutGridCity(sim);
	sim.world.data.stats.population = 5_000;
	let before = tilesByTier(sim)[1] ?? 0;

	expect(zoneMore(sim, "residential", [])).toBe(true);

	expect(tilesByTier(sim)[1] ?? 0).toBeGreaterThan(before);
});

test("a city out of land raises its nearest block a tier instead", () => {
	let sim = Simulation.create({ seed: "well-run", width: 64, height: 48 }, { trackChanges: false });
	layoutGridCity(sim);
	let raised = false;
	for (let block = 0; block < 120 && !raised; block++) {
		let before = tilesByTier(sim)[1] ?? 0;
		if (!zoneMore(sim, "residential", [])) break;
		raised = (tilesByTier(sim)[1] ?? 0) > before;
	}

	expect(raised).toBe(true);
}, 60_000);

test("a city out of room inside its limits buys the nearest parcel before building upward", () => {
	let sim = wealthy({
		seed: "well-run",
		width: 256,
		height: 192,
		settings: { ...DEFAULT_CONFIG.settings, cityLimits: "neighbours" },
	});
	let account = sim.world.data.governments[sim.world.data.player.government]!.account;
	let spent = () => -(sim.world.data.ledger.current[account]?.["land-purchase"] ?? 0);
	let raisedFirst = false;
	for (let block = 0; block < 400 && spent() === 0; block++) {
		let before = tilesByTier(sim)[1] ?? 0;
		if (!zoneMore(sim, "residential", [])) break;
		raisedFirst ||= spent() === 0 && (tilesByTier(sim)[1] ?? 0) > before;
	}

	expect(spent()).toBeGreaterThan(0);
	expect(raisedFirst).toBe(false);
}, 60_000);

/** Tiles a block and its street take, so the low ground in the cliff test fits a whole block. */
const BLOCK_SPAN = 7;

test("the player lays no street block on low ground a road cannot climb to", () => {
	let sim = wealthy({ seed: "well-run", width: 64, height: 48 });
	let { world } = sim;
	let { elevation, transport } = world.layers;
	let { roadMaxClimb, elevationStep, height, width } = world.data.config;
	let high = levelFor(roadMaxClimb * 3, elevationStep);
	let lowFrom = 0;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) if (transport.get({ x, y }) !== ROAD.none) lowFrom = y + 1;
	}
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) elevation.set({ x, y }, y >= lowFrom ? 0 : high);
	}
	let lowRoads = () => {
		let count = 0;
		for (let y = lowFrom; y < height; y++) {
			for (let x = 0; x < width; x++) if (transport.get({ x, y }) !== ROAD.none) count++;
		}
		return count;
	};
	expect(lowFrom).toBeLessThan(height - BLOCK_SPAN);

	for (let block = 0; block < 80; block++) zoneMore(sim, "residential", []);

	expect(lowRoads()).toBe(0);
}, 60_000);

test("a city past 250,000 residents gets its new blocks at the skyscraper tier", () => {
	let sim = Simulation.create({ seed: "well-run" }, { trackChanges: false });
	layoutGridCity(sim);
	sim.world.data.stats.population = 300_000;
	let before = tilesByTier(sim)[3] ?? 0;

	expect(zoneMore(sim, "residential", [])).toBe(true);

	expect(tilesByTier(sim)[3] ?? 0).toBeGreaterThan(before);
});

/** The grid town with a treasury deep enough that money never decides a test's moves. */
function wealthy(config: Parameters<typeof Simulation.create>[0] = { seed: "well-run" }) {
	let sim = Simulation.create(config, { trackChanges: false });
	layoutGridCity(sim);
	let world = sim.world;
	let account = world.data.governments[world.data.player.government]!.account;
	world.transfer(world.data.city.external, account, 100_000_000_00, "founding-reserve");
	return sim;
}

test("when no street has a lot left for a plant, the player lays an empty block for it", () => {
	let sim = wealthy({ seed: "well-run", width: 64, height: 48 });
	let rejections: Parameters<typeof placeWithStreets>[2] = [];
	let roads = () => [...sim.world.layers.transport.nonFill()].length;
	let before = roads();

	let placed = 0;
	while (placed < 400 && roads() === before) {
		if (placeWithStreets(sim, "generator", rejections)) placed += 1;
		else break;
	}
	expect(placeWithStreets(sim, "generator", rejections)).toBe(true);

	expect(rejections).toEqual([]);
	expect(roads()).toBeGreaterThan(before);
}, 60_000);

test("once the river's dry-month allowance is spoken for, new water comes from wells or the coast", () => {
	let months = BUENOS_AIRES_CLIMATE.months.map((month) => ({ ...month, rainfall: 0 }));
	let sim = wealthy({ seed: "well-run", climate: { ...BUENOS_AIRES_CLIMATE, months } });
	let rejections: Parameters<typeof addWaterSource>[1] = [];

	for (let source = 0; source < 16; source++) {
		expect(addWaterSource(sim, rejections)).toBe(true);
		sim.advanceTo(sim.world.data.time + DAY);
	}
	sim.advanceTo(sim.world.data.time + MONTH);

	let share = firmWaterShare(sim.world);
	let sources = sim.world.buildings().filter((b) => b.type === "waterPump" || b.type === "well");
	let river = sources.filter((b) => b.type === "waterPump" && share(b) < 1);
	let other = sources.filter((b) => share(b) === 1 || b.type === "well");
	expect(river.length).toBeLessThanOrEqual(Math.ceil(900 / 150) + 1);
	expect(other.length).toBeGreaterThan(0);
	expect(sources.length).toBeGreaterThanOrEqual(16);
}, 60_000);

test("a grid contract is signed once diesel's extra cost on its kWh exceeds the contract's upkeep", () => {
	let small = BUILDING_TYPES.gridContractSmall!;
	let breakEven = small.monthlyUpkeep / (0.226 - (small.capabilities.electricityPrice ?? 0));

	expect(contractPays(0.226, breakEven * 0.9, small)).toBe(false);
	expect(contractPays(0.226, breakEven * 1.1, small)).toBe(true);
	expect(contractPays(0.12, breakEven * 10, small)).toBe(false);
});

test("a city a few megawatts short signs the smallest contract that covers it, not the largest", () => {
	let contracts = ["gridContractLarge", "gridContractMedium", "gridContractSmall"].map(
		(id) => BUILDING_TYPES[id]!,
	);

	expect(contractCovering(contracts, 4_000)?.id).toBe("gridContractSmall");
	expect(contractCovering(contracts, 40_000)?.id).toBe("gridContractMedium");
	expect(contractCovering(contracts, 4_000_000)?.id).toBe("gridContractLarge");
	expect(contractCovering([], 4_000)).toBeNull();
});

test("a careful player raises the tax its city levies while its treasury runs a deficit", () => {
	let { sim } = played(0);
	let government = sim.world.data.governments[sim.world.data.player.government]!;
	let before = government.taxRates.business;
	let { account } = government;
	sim.world.transfer(
		account,
		sim.world.data.city.external,
		sim.world.balance(account),
		"test-drain",
	);
	sim.world.data.ledger.previous[account] = {
		"generation-fuel": -1_000_000,
		electricity: 10_000,
	};

	playMonth(sim);

	expect(government.taxRates.business).toBeCloseTo(before + 0.01, 9);
});

test("a spendthrift levies no tax of its own and opens more services than need asks", () => {
	let services = (owned: Array<{ type: string }>) =>
		owned.filter((building) => building.type === "school" || building.type === "clinic").length;
	let careful = played(12);
	let { sim, owned } = played(12, { finances: "spendthrift" });
	let government = sim.world.data.governments[sim.world.data.player.government]!;

	expect(government.taxRates.business).toBe(0);
	expect(services(owned)).toBeGreaterThan(services(careful.owned));
}, 120_000);

test("a player told to burn diesel adds generators and signs no contract", () => {
	let { owned } = played(12, { power: "diesel" });

	expect(owned.some((building) => building.type.startsWith("gridContract"))).toBe(false);
}, 60_000);

test("a contract too wide for one block gets an empty area of several blocks laid for it", () => {
	let sim = wealthy({ seed: "well-run", width: 128, height: 96 });
	sim.world.data.stats.population = 30_000;
	let rejections: Parameters<typeof placeWithStreets>[2] = [];

	expect(placeWithStreets(sim, "gridContractMedium", rejections)).toBe(true);
	expect(rejections).toEqual([]);
}, 60_000);

test("a player in a game asking for dense sewers builds an outfall, then sewers its streets", () => {
	let sim = Simulation.create(
		{
			seed: "well-run",
			settings: { ...DEFAULT_CONFIG.settings, landIncome: "spendable", sewerRequirement: "dense" },
		},
		{ trackChanges: false },
	);
	layoutGridCity(sim);
	let world = sim.world;
	let account = world.data.governments[world.data.player.government]?.account ?? "";
	world.transfer(world.data.city.external, account, 50_000_000, "test-grant");
	let rejections: StepRejection[] = [];

	sewerCity(sim, rejections, 0);
	let outfalls = [...world.buildings()].filter((building) => building.type === "sewageOutfall");
	expect(outfalls).toHaveLength(1);
	expect(unseweredStreets(world).size).toBeGreaterThan(0);

	sewerCity(sim, rejections, 0);
	expect(rejections).toEqual([]);
	expect(unseweredStreets(world).size).toBe(0);
}, 60_000);

test("a player in a game that asks for no sewers builds none", () => {
	let sim = Simulation.create(
		{ seed: "well-run", settings: { ...DEFAULT_SETTINGS, sewerRequirement: "nowhere" } },
		{ trackChanges: false },
	);
	layoutGridCity(sim);
	let rejections: StepRejection[] = [];

	sewerCity(sim, rejections, 0);

	expect([...sim.world.buildings()].some((building) => building.type === "sewageOutfall")).toBe(
		false,
	);
});

test("a city's sewage gets lagoons while small and a plant once it outgrows them", () => {
	let works = ["treatmentPlant", "sewageLagoons", "treatmentPlantSmall"].map(
		(id) => BUILDING_TYPES[id]!,
	);
	expect(worksCovering(works, 600)?.id).toBe("sewageLagoons");
	expect(worksCovering(works, 3_000)?.id).toBe("treatmentPlantSmall");
	expect(worksCovering(works, 400_000)?.id).toBe("treatmentPlant");
	expect(worksCovering([], 600)).toBeNull();
});

/** A grid town whose player follows `streets`, given money enough to zone without waiting. */
function plannedTown(streets: WellRunOptions["streets"]) {
	let sim = Simulation.create(
		{
			seed: "growth",
			width: 256,
			height: 256,
			settings: { ...DEFAULT_CONFIG.settings, landIncome: "spendable" },
		},
		{ trackChanges: false },
	);
	layoutGridCity(sim);
	let world = sim.world;
	let account = world.data.governments[world.data.player.government]?.account ?? "";
	world.transfer(world.data.city.external, account, 500_000_000, "test-grant");
	playMonth(sim, { streets });
	return sim;
}

test("a careless player zones homes north of the main street and jobs past an empty gap", () => {
	let sim = plannedTown("careless");
	let y0 = starterLayout(sim).origin.y;
	let rejections: StepRejection[] = [];
	let before = new Set(zonedTiles(sim).map(({ x, y }) => `${x},${y}`));
	for (let block = 0; block < 6; block++) {
		zoneMore(sim, "residential", rejections);
		zoneMore(sim, "industrial", rejections);
	}

	let added = zonedTiles(sim).filter(({ x, y }) => !before.has(`${x},${y}`));
	let homes = added.filter(({ zone }) => zone === ZONE.residential);
	let jobs = added.filter(({ zone }) => zone === ZONE.industrial);
	expect(homes.length).toBeGreaterThan(0);
	expect(jobs.length).toBeGreaterThan(0);
	expect(homes.every(({ y }) => y < y0)).toBe(true);
	expect(jobs.every(({ y }) => y > y0 + 4 * 7)).toBe(true);
}, 60_000);

test("a careless player joins its jobs to the town by one avenue across land it leaves empty", () => {
	let sim = plannedTown(undefined);
	let origin = starterLayout(sim).origin;
	let gap = { top: origin.y + 2 * 7 + 1, bottom: origin.y + 4 * 7 - 1 };
	let crossingsOf = (town: Simulation) => {
		let { transport } = town.world.layers;
		let columns = new Set<number>();
		for (let y = gap.top; y <= gap.bottom; y++) {
			for (let x = 0; x < transport.width; x++) {
				if (transport.get({ x, y }) !== ROAD.none) columns.add(x);
			}
		}
		return columns;
	};
	let opening = crossingsOf(sim);
	sim = plannedTown("careless");
	let rejections: StepRejection[] = [];
	for (let block = 0; block < 12; block++) zoneMore(sim, "industrial", rejections);

	let { transport } = sim.world.layers;
	let added = [...crossingsOf(sim)].filter((x) => !opening.has(x));
	expect(added).toEqual([origin.x + 1 + 2 * 7]);
	expect(transport.get({ x: origin.x + 1 + 2 * 7, y: gap.top })).toBe(ROAD.avenue);
	expect(zonedTiles(sim).some(({ y }) => y >= gap.top && y <= gap.bottom)).toBe(false);
}, 60_000);

test("a good player lays an avenue along every seventh street of its grid", () => {
	let count = (sim: Simulation) => {
		let { transport } = sim.world.layers;
		let avenues = 0;
		for (let y = 0; y < transport.height; y++) {
			for (let x = 0; x < transport.width; x++) {
				if (transport.get({ x, y }) === ROAD.avenue) avenues++;
			}
		}
		return avenues;
	};
	let zoneOut = (sim: Simulation) => {
		let rejections: StepRejection[] = [];
		for (let block = 0; block < 120; block++) zoneMore(sim, "residential", rejections);
	};
	let good = plannedTown("good");
	let plain = plannedTown(undefined);

	zoneOut(good);
	zoneOut(plain);

	expect(count(good)).toBeGreaterThan(count(plain));
}, 120_000);

/** Every zoned tile of the map, with its zone code. */
test("a careless player cuts a road that joins its jobs to its homes beside the one avenue", () => {
	let sim = plannedTown("careless");
	let origin = starterLayout(sim).origin;
	let rejections: StepRejection[] = [];
	for (let block = 0; block < 12; block++) zoneMore(sim, "industrial", rejections);
	let jobsTop = origin.y + 4 * 7;
	let avenue = origin.x + 1 + 2 * 7;
	let jobs = zonedTiles(sim).filter(({ y }) => y > jobsTop);
	let west = Math.min(...jobs.map(({ x }) => x)) - 1;
	let corridor = west - 7;
	let row = jobsTop + 7;
	buildRoad(sim, { x: corridor, y: origin.y }, { x: corridor, y: row });
	buildRoad(sim, { x: corridor, y: row }, { x: west, y: row });
	expect(reachesWithoutAvenue(sim, avenue)).toBe(true);

	cutSideLinks(sim, rejections);

	expect(reachesWithoutAvenue(sim, avenue)).toBe(false);
	expect(sim.world.layers.transport.get({ x: corridor, y: origin.y + 3 * 7 })).not.toBe(ROAD.none);
	expect(sim.world.layers.transport.get({ x: avenue, y: origin.y + 3 * 7 })).toBe(ROAD.avenue);
}, 60_000);

/** Whether a road from the main street reaches the jobs' grid without the careless avenue's gap. */
function reachesWithoutAvenue(sim: Simulation, avenue: number): boolean {
	let origin = starterLayout(sim).origin;
	let { transport } = sim.world.layers;
	let gap = { top: origin.y + 2 * 7 + 1, bottom: origin.y + 4 * 7 - 1 };
	let target = `${avenue},${origin.y + 4 * 7}`;
	let start = { x: origin.x + 1, y: origin.y };
	let seen = new Set([`${start.x},${start.y}`]);
	let queue = [start];
	for (let tile = queue.pop(); tile !== undefined; tile = queue.pop()) {
		if (`${tile.x},${tile.y}` === target) return true;
		for (let [dx, dy] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1],
		] as const) {
			let next = { x: tile.x + dx, y: tile.y + dy };
			let key = `${next.x},${next.y}`;
			if (seen.has(key) || !transport.inBounds(next) || transport.get(next) === ROAD.none) continue;
			if (next.x === avenue && next.y >= gap.top && next.y <= gap.bottom) continue;
			seen.add(key);
			queue.push(next);
		}
	}
	return false;
}

function zonedTiles(sim: Simulation): Array<{ x: number; y: number; zone: number }> {
	let { zoning } = sim.world.layers;
	let tiles: Array<{ x: number; y: number; zone: number }> = [];
	for (let y = 0; y < zoning.height; y++) {
		for (let x = 0; x < zoning.width; x++) {
			let zone = zoning.get({ x, y });
			if (zone !== 0) tiles.push({ x, y, zone });
		}
	}
	return tiles;
}
