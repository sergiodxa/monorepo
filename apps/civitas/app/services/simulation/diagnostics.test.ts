/**
 * Tests for the engine's diagnostics: each reason a lot stays empty or a household moves fires in
 * a world built to cause it, the records reach the page through the change stream and the worker
 * host, the messages carry the numbers, and reading them never changes the simulation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { WorldOverrides } from "~/app/test/simulation";

import { nonconformities } from "~/app/test/messages";
import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { DevelopmentReport, LotBlock, MigrationReport } from "./diagnostics";
import type { WorkerMessage } from "./protocol";

import { DAY, HOUR, MONTH, WEEK } from "./calendar";
import { TERRAIN } from "./catalog";
import { emptyDiagnostics, explain, explainCommute } from "./diagnostics";
import { Simulation } from "./engine";
import { rectEdgeNeighbors, rectTiles } from "./geometry";
import { SimulationHost } from "./host";
import { DEFAULT_SETTINGS } from "./settings";

/** A world laid out as the starter city, without its generator and pump unless `utilities`. */
function laidOut(config: WorldOverrides = {}, utilities = false): Simulation {
	let sim = createSmallWorld(config, { trackChanges: false });
	let layout = layoutStarterCity(sim);
	if (utilities) buildStarterUtilities(sim, layout);
	return sim;
}

/** Today's development record for `zone`. */
function zoneReport(sim: Simulation, zone: DevelopmentReport["zone"]): DevelopmentReport {
	let report = sim.diagnostics().development.find((entry) => entry.zone === zone);
	if (report === undefined) return expect.fail(`no development record for ${zone}`);
	return report;
}

/** How many of `zone`'s lots `block` keeps empty today. */
function blocked(sim: Simulation, zone: DevelopmentReport["zone"], block: LotBlock): number {
	return zoneReport(sim, zone).survey?.blocked[block] ?? 0;
}

/** Zones a 4 by 4 residential area the player may zone that no road touches. */
function zoneAwayFromRoads(sim: Simulation) {
	let { width, height } = sim.world.data.config;
	let network = sim.world.network();
	for (let y = 0; y + 4 <= height; y++) {
		for (let x = 0; x + 4 <= width; x++) {
			let area = { x, y, width: 4, height: 4 };
			if (network.accessOf({ x: x - 1, y: y - 1, width: 6, height: 6 }) !== null) continue;
			if ([...rectTiles(area)].some((tile) => sim.world.layers.zoning.get(tile) !== 0)) continue;
			let command = { type: "zone", actor: sim.player, zone: "residential", area } as const;
			if (isSuccess(sim.preview(command))) {
				sim.execute(command);
				return;
			}
		}
	}
	expect.fail("no area away from roads");
}

describe("development diagnostics", () => {
	test("counts lots without a road to the region", () => {
		let sim = laidOut({ connections: { electricityImport: 0 } });
		zoneAwayFromRoads(sim);
		sim.advanceTo(DAY);

		let report = zoneReport(sim, "residential");
		expect(report.demand).toBeGreaterThan(0);
		expect(blocked(sim, "residential", "no-road")).toBeGreaterThan(0);
	});

	test("recounts lots once the map changes", () => {
		let sim = laidOut({ connections: { electricityImport: 0 } });
		sim.advanceTo(DAY);
		let before = zoneReport(sim, "residential").survey?.lots ?? 0;
		zoneAwayFromRoads(sim);
		sim.advanceTo(2 * DAY);

		expect(zoneReport(sim, "residential").survey?.lots).toBeGreaterThan(before);
	});

	test("counts lots the networks have no electricity for, with the load it measured", () => {
		let sim = laidOut({ connections: { electricityImport: 0 } });
		sim.advanceTo(DAY);

		let survey = zoneReport(sim, "residential").survey;
		expect(survey?.blocked.electricity).toBeGreaterThan(0);
		expect(survey?.electricity).toMatchObject({ committed: 0, available: 0 });
		expect(survey?.electricity.needed).toBeGreaterThan(0);
		expect(sim.diagnostics().messages).toContainEqual({
			id: "development.stalled",
			params: expect.objectContaining({
				zone: "residential",
				electricity: survey?.blocked.electricity,
				powerCommitted: 0,
				powerAvailable: 0,
			}),
		});
	});

	test("counts lots the networks have no water for", () => {
		let sim = laidOut({ connections: { waterImport: 0 } });
		sim.advanceTo(DAY);

		expect(blocked(sim, "residential", "water")).toBeGreaterThan(0);
	});

	test("counts lots developers cannot afford", () => {
		let sim = laidOut({ startingInvestment: 0 });
		sim.advanceTo(DAY);

		let survey = zoneReport(sim, "residential").survey;
		expect(survey?.blocked.funds).toBeGreaterThan(0);
		expect(survey?.funds.balance).toBe(0);
	});

	test("counts lots too steep for the building", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let layout = layoutStarterCity(sim);
		let residential = layout.blocks.find((block) => block.zone === "residential")?.area;
		if (residential === undefined) return expect.fail("the starter layout has a residential block");
		for (let tile of rectTiles(residential)) {
			sim.world.setTile("elevation", tile, (tile.x + tile.y) % 2 === 0 ? 10 : 12);
		}
		sim.advanceTo(DAY);

		expect(blocked(sim, "residential", "site")).toBeGreaterThan(0);
	});

	test("counts shop lots waiting for demand in a city nobody lives in", () => {
		let sim = laidOut({}, true);
		sim.advanceTo(DAY);

		let report = zoneReport(sim, "commercial");
		expect(report.demand).toBeLessThanOrEqual(0);
		expect(blocked(sim, "commercial", "no-demand")).toBeGreaterThan(0);
		expect(report.survey?.open).toBe(0);
	});

	test("lists what started instead of a survey on a day something did", () => {
		let sim = laidOut({}, true);
		let started = false;
		for (let day = 1; day <= 30 && !started; day++) {
			sim.advanceTo(day * DAY);
			let report = zoneReport(sim, "residential");
			started = Object.keys(report.started).length > 0;
			if (started) expect(report.survey).toBeNull();
		}
		expect(started).toBe(true);
	});
});

describe("migration diagnostics", () => {
	test("reports that no dwelling is vacant in an empty world", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		sim.advanceTo(WEEK);

		let report = sim.diagnostics().migration;
		expect(report?.arrival.cause).toBe("no-vacant-dwelling");
		expect(report?.arrival.budget).toBeNull();
		expect(sim.diagnostics().messages).toContainEqual({
			id: "migration.no-arrivals.no-vacant-dwelling",
			params: {},
		});
	});

	test("reports arrivals with the newcomer's budget against the region", () => {
		let sim = laidOut({ settings: { ...DEFAULT_SETTINGS, wageLevel: "city" } }, true);
		let arrived = false;
		for (let week = 1; week <= 12 && !arrived; week++) {
			sim.advanceTo(week * WEEK);
			let report = sim.diagnostics().migration;
			arrived = (report?.arrivals ?? 0) > 0;
			if (!arrived) continue;
			expect(report?.arrival.cause).toBe("chosen");
			expect(report?.arrival.budget?.value).toBeGreaterThan(0);
			expect(report?.arrival.share).toBeGreaterThan(0.5);
			expect(sim.diagnostics().messages).toContainEqual({
				id: "migration.arrived",
				params: { people: report?.arrivals, kept: expect.any(Number), region: 900 },
			});
		}
		expect(arrived).toBe(true);
	});

	test("reports departures for a better-paid region with the lead and the cost of moving", () => {
		let sim = laidOut({}, true);
		sim.advanceTo(3 * MONTH);
		sim.world.data.config.migration.referenceIncome = 20_000;
		sim.advanceTo(3 * MONTH + WEEK);

		let report = sim.diagnostics().migration;
		expect(report?.departure.cause).toBe("region-pays-better");
		expect(report?.departure.regionLead).toBeGreaterThan(0);
		expect(report?.arrival.cause).toBe("region-pays-better");
	});

	test("reports departures of unemployed households whose savings ran out", () => {
		let sim = laidOut({ migration: { movingCost: Number.MAX_SAFE_INTEGER } }, true);
		sim.advanceTo(6 * MONTH);
		sim.world.data.config.connections.regionalJobs = 0;
		let { households, external } = sim.world.data.city;
		sim.world.transfer(households, external, sim.world.balance(households), "test-drain");
		sim.advanceTo(6 * MONTH + WEEK);

		let report = sim.diagnostics().migration;
		expect(report?.departure.cause).toBe("savings-exhausted");
		expect(report?.departure.savings).toBeLessThan(report?.departure.livingCost ?? 0);
	});
});

describe("utility and economy diagnostics", () => {
	test("reports each network component's production, imports, demand and served share", () => {
		let sim = laidOut({}, true);
		sim.advanceTo(MONTH);

		let electricity = sim.diagnostics().utilities.find((entry) => entry.utility === "electricity");
		let regional = electricity?.components.find((component) => component.regional);
		expect(regional?.importCapacity).toBe(sim.world.data.config.connections.electricityImport);
		expect(regional?.demand).toBeCloseTo(sim.world.data.stats.electricity.demand, 6);
		expect(regional?.served).toBe(1);
	});

	test("lists the month's largest flows, largest first, from last month's books", () => {
		let sim = laidOut({}, true);
		sim.advanceTo(2 * MONTH);

		let economy = sim.diagnostics().economy;
		expect(economy?.outflows.length).toBeGreaterThan(0);
		let amounts = economy?.outflows.map((flow) => flow.amount) ?? [];
		expect(amounts).toEqual([...amounts].sort((a, b) => b - a));
		let [largest] = economy?.outflows ?? [];
		let { city, ledger } = sim.world.data;
		let id = {
			treasury: city.municipality,
			households: city.households,
			businesses: city.businesses,
		};
		expect(
			-(ledger.previous[id[largest?.account ?? "treasury"]]?.[largest?.reason ?? ""] ?? 0),
		).toBe(largest?.amount);
	});
});

describe("water planning diagnostics", () => {
	/** The messages one water plan, or one river report, explains. */
	let explained = (diagnostics: Partial<ReturnType<typeof emptyDiagnostics>>) =>
		explain({ ...emptyDiagnostics(), ...diagnostics }).map((entry) => entry.id);

	test("warns from 80% of the dry-month water committed until developers stop", () => {
		let plan = (committed: number) => explained({ waterPlan: { committed, available: 1_000 } });
		expect(plan(700)).toEqual([]);
		expect(plan(800)).toEqual(["development.water-near"]);
		expect(plan(1_000)).toEqual([]);
	});

	test("says where the sea lies beside a water warning when the city has no shore", () => {
		let coast = { direction: "east" as const, kilometres: 0.8 };
		let plan = { committed: 900, available: 1_000 };
		expect(explained({ waterPlan: plan, coast })).toEqual([
			"development.water-near",
			"development.water-inland",
		]);
		expect(explained({ coast })).toEqual([]);
		expect(explained({ waterPlan: plan })).toEqual(["development.water-near"]);
	});

	test("names the river once intakes could take 70% of a dry month's allowance, in any month", () => {
		let river = (capacity: number, allowance: number) =>
			explained({
				utilities: [
					{
						utility: "water",
						components: [],
						solved: 0,
						river: { allowance, firm: 2_340, capacity, served: 1 },
					},
				],
			});
		expect(river(1_500, 8_000)).toEqual([]);
		expect(river(1_700, 8_000)).toEqual(["utility.river"]);
		expect(river(1_700, 2_000)).toEqual(["utility.river"]);
	});

	test("reports the regional water committed against what a dry month supplies", () => {
		let sim = laidOut({}, true);
		sim.advance(DAY);
		let plan = sim.diagnostics().waterPlan;
		expect(plan?.available).toBeGreaterThan(0);
		expect(plan?.committed).toBeGreaterThan(0);
	});
});

describe("diagnostics as observers", () => {
	test("reading them never changes what happens", () => {
		let watched = laidOut({}, true);
		let unwatched = laidOut({}, true);
		for (let day = 1; day <= 90; day++) {
			watched.advanceTo(day * DAY);
			watched.diagnostics();
		}
		unwatched.advanceTo(90 * DAY);

		expect(watched.snapshot()).toEqual(unwatched.snapshot());
	});

	test("reach the page as the latest record of each system", () => {
		let sim = createSmallWorld({}, { trackChanges: true });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.takeChanges();
		sim.advanceTo(WEEK);

		let changes = sim.takeChanges().filter((change) => change.type === "diagnostics");
		expect(changes.map((change) => change.key).sort()).toEqual([
			"coast",
			"development",
			"litter",
			"migration",
			"riverQuality",
			"traffic",
			"utilities",
			"waste",
			"waterPlan",
		]);
		let migration = changes.find((change) => change.key === "migration");
		expect(migration?.value).toEqual(sim.diagnostics().migration);
	});

	test("the worker host answers a diagnostics request with the same id", () => {
		let messages: WorkerMessage[] = [];
		let host = new SimulationHost((message) => messages.push(message), {
			now: () => 0,
			schedule: () => () => {},
		});
		host.handle({ type: "init", config: { seed: "host-diagnostics", width: 128, height: 96 } });
		host.handle({ type: "step", ticks: WEEK / HOUR });
		host.handle({ type: "diagnostics", id: 7 });

		let answer = messages.at(-1);
		expect(answer?.type).toBe("diagnostics");
		if (answer?.type !== "diagnostics") return;
		expect(answer.id).toBe(7);
		expect(answer.diagnostics.development.length).toBeGreaterThan(0);
		expect(answer.diagnostics.messages).toContainEqual({
			id: "migration.no-arrivals.no-vacant-dwelling",
			params: {},
		});
	});
});

describe("explain", () => {
	test("tells why nothing started as the survey's counts and loads", () => {
		let sim = laidOut({ connections: { electricityImport: 0 } });
		zoneAwayFromRoads(sim);
		sim.advanceTo(DAY);
		let survey = zoneReport(sim, "residential").survey;

		let stalled = explain(sim.diagnostics()).find(
			(each) => each.id === "development.stalled" && each.params.zone === "residential",
		);

		expect(stalled?.params).toMatchObject({
			lots: survey?.lots,
			noRoad: survey?.blocked["no-road"],
			open: survey?.open,
			powerAvailable: survey?.electricity.available,
		});
	});

	test("tells that nobody arrived because no dwelling is vacant", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		sim.advanceTo(WEEK);

		expect(explain(sim.diagnostics())).toContainEqual({
			id: "migration.no-arrivals.no-vacant-dwelling",
			params: {},
		});
	});

	test("a pump on a street joined to nothing of the town's says it feeds nobody", () => {
		let settings = { ...DEFAULT_SETTINGS, cityLimits: "open" as const };
		let sim = Simulation.create({ seed: "growth", width: 512, height: 384, settings });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let below = { type: "build-road" as const, actor: sim.player };
		expect(
			isSuccess(sim.execute({ ...below, from: { x: 415, y: 194 }, to: { x: 426, y: 194 } })),
		).toBe(true);
		let pump = { type: "place-building" as const, actor: sim.player, building: "waterPump" };
		expect(isSuccess(sim.execute({ ...pump, x: 427, y: 194 }))).toBe(true);
		sim.advanceTo(sim.world.data.time + DAY);

		expect(explain(sim.diagnostics())).toContainEqual(
			expect.objectContaining({
				id: "utility.stranded",
				params: expect.objectContaining({ utility: "water", capacity: 150, demand: 0 }),
			}),
		);
	});

	test("a pump no line touches says it feeds nobody", () => {
		let sim = laidOut({});
		let { terrain } = sim.world.layers;
		let placed = false;
		for (let y = 0; y < terrain.height && !placed; y++) {
			for (let x = 0; x < terrain.width && !placed; x++) {
				let site = { x, y, width: 2, height: 2 };
				if (!rectEdgeNeighbors(site).some((tile) => terrain.get(tile) === TERRAIN.water)) continue;
				if (sim.world.utilityNetwork("water").accessOf(site) !== null) continue;
				if (sim.world.utilityNetwork("electricity").accessOf(site) !== null) continue;
				let command = { type: "place-building" as const, actor: sim.player, building: "waterPump" };
				placed = isSuccess(sim.execute({ ...command, x, y }));
			}
		}
		expect(placed).toBe(true);
		sim.advanceTo(sim.world.data.time + DAY);

		expect(explain(sim.diagnostics())).toContainEqual({
			id: "utility.unjoined",
			params: { utility: "water", sources: 1 },
		});
	});

	test("every message over two years of a growing city conforms to the catalogue", () => {
		let sim = laidOut({}, true);
		let seen = new Set<string>();
		for (let month = 1; month <= 24; month++) {
			sim.advanceTo(month * MONTH);
			for (let each of explain(sim.diagnostics())) {
				seen.add(each.id);
				expect(nonconformities(each)).toEqual([]);
			}
		}

		expect(seen).toContain("migration.arrived");
		expect(seen).toContain("utility.regional");
		expect(seen).toContain("economy.largest-outflow");
	});
});

describe("school reach", () => {
	/** A week's report with no moves, `pupils` without a school in reach, and buses running or not. */
	function report(pupils: number, buses: boolean): MigrationReport {
		return {
			arrivals: 0,
			departures: 0,
			arrival: {
				cause: "chosen",
				budget: null,
				referenceIncome: 0,
				share: 1,
				vacantDwellings: 0,
				openJobs: 0,
				movers: 0,
			},
			departure: {
				cause: null,
				budget: null,
				regionLead: 0,
				paybackMonths: 0,
				movingCost: 0,
				savings: 0,
				livingCost: 0,
				unemployed: 0,
				pricedOut: [0, 0, 0, 0, 0, 0, 0, 0],
				scarcity: 1,
			},
			services: { school: 1, care: 1, clean: 1, weight: 0, pull: 1, leaving: 0 },
			unreached: { pupils, buses },
		};
	}

	/** The messages explaining `report(pupils, buses)`'s week. */
	function week(pupils: number, buses: boolean) {
		let migration = report(pupils, buses);
		return explain({ ...emptyDiagnostics(), migration }).map((each) => each.id);
	}

	test("explains a week's departures of residents rent prices out of the city", () => {
		let migration = { ...report(0, false), departures: 6 };
		migration.departure = {
			...migration.departure,
			cause: "priced-out",
			pricedOut: [4, 8, 0, 0, 0, 0, 0, 0],
			scarcity: 1.3,
		};
		let [left] = explain({ ...emptyDiagnostics(), migration }).filter(
			(each) => each.id === "migration.left.priced-out",
		);
		expect(left?.params).toMatchObject({ people: 6, priced: 12 });
		expect(left?.params.rise).toBeCloseTo(0.3, 10);
	});

	test("names the care dirty air and noise add, and the share each source causes", () => {
		let migration = {
			...report(0, false),
			exposure: { burden: 0.1, bySource: { traffic: 0.06, industry: 0.03, other: 0.01 } },
		};
		let [line] = explain({ ...emptyDiagnostics(), migration }).filter(
			(each) => each.id === "migration.services.care-exposure",
		);
		expect(line?.params.extra).toBeCloseTo(0.1);
		expect(line?.params.traffic).toBeCloseTo(0.6);

		migration.exposure.burden = 0.01;
		expect(
			explain({ ...emptyDiagnostics(), migration }).some(
				(each) => each.id === "migration.services.care-exposure",
			),
		).toBe(false);
	});

	test("names uncollected waste when it, rather than schools and care, sends families away", () => {
		let left = (clean: number, school: number) => {
			let migration = report(0, false);
			migration.departures = 12;
			migration.departure.cause = "services-missing";
			migration.services = { ...migration.services, school, clean };
			return explain({ ...emptyDiagnostics(), migration })
				.filter((each) => each.id.startsWith("migration.left."))
				.map((each) => each.id);
		};

		expect(left(0.2, 1)).toEqual(["migration.left.waste-uncollected"]);
		expect(left(0.9, 0.5)).toEqual(["migration.left.services-missing"]);
	});

	test("warns that word of missing schools is spreading before arrivals fall", () => {
		let spreading = (school: number, heard: number) => {
			let migration = report(0, false);
			migration.services = {
				school,
				care: 1,
				clean: 1,
				weight: 0.9,
				pull: 1 - 0.9 * 0.7 * (1 - heard),
				leaving: 0,
				repute: { school: heard, care: 1 },
				settling: 1 - 0.9 * 0.7 * (1 - school),
			};
			return explain({ ...emptyDiagnostics(), migration }).filter(
				(each) => each.id === "migration.services.word-spreading",
			);
		};

		expect(spreading(0.5, 0.95)[0]?.params.fewer).toBeCloseTo(0.315);
		expect(spreading(0.95, 0.95)).toEqual([]);
		expect(spreading(1, 0.5)).toEqual([]);
	});

	test("suggests school buses while pupils have no school in walking reach", () => {
		expect(week(12, false)).toContain("migration.services.no-school-in-reach");
		expect(week(12, true)).toContain("migration.services.no-school-by-bus");
		expect(week(0, false)).not.toContain("migration.services.no-school-in-reach");
	});
});

describe("explainCommute", () => {
	test("names those too far from work and those the jams make late apart, with each one's worst district", () => {
		let district = (
			id: number,
			lived: number,
			jammed: number,
			complaint: "distance" | "jams" | null,
		) => ({
			district: id,
			residents: 1_000,
			minutes: lived - jammed,
			jammed,
			lived,
			satisfaction: complaint === null ? 0.5 : 0.2,
			complaint,
		});
		let messages = explainCommute({
			expectation: 10,
			districts: [
				district(0, 8, 1, null),
				district(1, 14, 0, "distance"),
				district(2, 18, 4, "jams"),
				district(3, 22, 6, "jams"),
			],
		});

		expect(messages).toEqual([
			{ id: "commute.far", params: { districts: 1, people: 1_000, minutes: 14, expected: 10 } },
			{
				id: "commute.jammed",
				params: { districts: 2, people: 2_000, minutes: 16, jammed: 6, expected: 10 },
			},
		]);
	});
});
