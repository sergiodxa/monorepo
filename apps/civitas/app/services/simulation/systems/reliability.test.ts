/**
 * Tests for the reliability system's wear: standing buildings and road segments start new and
 * wear month by month, a game with wear off keeps everything as built, and plants fail into
 * repairs as often as the game's breakdown setting says, and worn roads close while repaired.
 * The budget sets how fast roads wear and whether potholes are resurfaced or only patched.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { GameSettings } from "../settings";

import { DAY, HOUR, MONTH } from "../calendar";
import { toCentavos } from "../money";
import { conditionAt, FULL_CONDITION } from "../reliability";
import { potholesOf } from "../road-wear";
import { DEFAULT_SETTINGS } from "../settings";
import { segmentMinutes } from "../zones";

import { reliability as reliabilitySystem } from "./reliability";

/** The starter city a month in, wearing at `wear`, its roads' owner funding `funded` of their upkeep. */
function streets(funded = 1, wear: GameSettings["wear"] = "on") {
	let sim = createSmallWorld({ settings: { ...DEFAULT_SETTINGS, wear } }, { trackChanges: false });
	layoutStarterCity(sim);
	let [segment] = Object.values(sim.world.data.roads.segments);
	let owner = sim.world.data.governments[segment?.owner ?? ""];
	if (owner !== undefined) {
		owner.policies["asset-maintenance"] = {
			policy: "asset-maintenance/budget",
			parameters: { funded },
			enactedAt: 0,
		};
	}
	sim.advanceTo(MONTH);
	return sim;
}

describe("reliability", () => {
	test("operating buildings and road segments wear from their first month", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);
		sim.advanceTo(12 * MONTH);

		let operating = sim.world.buildings().filter((building) => building.status === "operating");
		expect(operating.length).toBeGreaterThan(0);
		for (let building of operating) {
			expect(building.condition?.rate).toBeGreaterThan(0);
			expect(conditionAt(building.condition!, sim.world.data.time)).toBeLessThan(FULL_CONDITION);
		}
		let segments = Object.values(sim.world.data.roads.segments);
		expect(segments.length).toBeGreaterThan(0);
		for (let segment of segments) expect(segment.condition?.rate).toBeGreaterThan(0);
	});

	test("with wear off everything keeps its full condition", () => {
		let sim = createSmallWorld(
			{ settings: { ...DEFAULT_SETTINGS, wear: "off" } },
			{ trackChanges: false },
		);
		layoutStarterCity(sim);
		sim.advanceTo(12 * MONTH);

		for (let building of sim.world.buildings()) {
			if (building.condition === undefined) continue;
			expect(conditionAt(building.condition, sim.world.data.time)).toBe(FULL_CONDITION);
		}
	});

	test("plants fail and go out of service for repairs, more with frequent breakdowns", () => {
		let outages = (failures: "off" | "frequent") => {
			let sim = createSmallWorld(
				{ settings: { ...DEFAULT_SETTINGS, failures } },
				{ trackChanges: false },
			);
			buildStarterUtilities(sim, layoutStarterCity(sim));
			let seen = 0;
			for (let month = 1; month <= 60; month++) {
				sim.advanceTo(month * MONTH);
				seen += sim.world.buildings().filter((building) => building.outage !== undefined).length;
			}
			return seen;
		};
		expect(outages("frequent")).toBeGreaterThan(0);
		expect(outages("off")).toBe(0);
	});

	test("worn, unrepaved road segments fail and close for repairs, more with frequent breakdowns", () => {
		let closures = (failures: "off" | "frequent") => {
			let sim = createSmallWorld(
				{ settings: { ...DEFAULT_SETTINGS, failures } },
				{ trackChanges: false },
			);
			layoutStarterCity(sim);
			sim.execute({
				type: "enact-policy",
				actor: sim.player,
				policy: "asset-maintenance/budget",
				parameters: { funded: 0 },
			});
			sim.advanceTo(MONTH);
			let seen = 0;
			for (let month = 2; month <= 60; month++) {
				for (let segment of Object.values(sim.world.data.roads.segments)) {
					segment.condition = { value: 0, at: sim.world.data.time, rate: 0 };
				}
				sim.advanceTo(month * MONTH);
				let segments = Object.values(sim.world.data.roads.segments);
				seen += segments.filter((segment) => segment.outage !== undefined).length;
			}
			return seen;
		};
		expect(closures("frequent")).toBeGreaterThan(0);
		expect(closures("off")).toBe(0);
	});

	test("each month's report sums condition, maintenance and every failure with its repair", () => {
		let sim = createSmallWorld(
			{ settings: { ...DEFAULT_SETTINGS, failures: "frequent" } },
			{ trackChanges: false },
		);
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let { businesses, external } = sim.world.data.city;
		sim.world.transfer(external, businesses, toCentavos(1_000_000), "investment");
		let failures = 0;
		for (let month = 1; month <= 24; month++) {
			sim.advanceTo(month * MONTH);
			let { reliability, messages } = sim.diagnostics();
			expect(reliability?.buildings.count).toBeGreaterThan(0);
			expect(reliability?.maintenance.paid).toBe(reliability?.maintenance.needed);
			expect(messages.filter((each) => each.id === "reliability.month")).toHaveLength(1);
			for (let failure of reliability?.failures ?? []) {
				expect(failure.cost).toBeGreaterThan(0);
				failures += 1;
			}
		}
		expect(failures).toBeGreaterThan(0);
	});

	test("a breakdown that leaves residents without power sends one alert naming the plant", () => {
		let sim = createSmallWorld({
			settings: { ...DEFAULT_SETTINGS, failures: "frequent" },
			connections: { electricityImport: 0, waterImport: 0 },
		});
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let alerts = [];
		for (let month = 1; month <= 60; month++) {
			sim.advanceTo(month * MONTH);
			sim.advanceTo(month * MONTH + 2 * HOUR);
			let changes = sim.takeChanges();
			alerts.push(
				...changes.flatMap((change) => (change.type === "breakdown" ? [change.alert] : [])),
			);
		}
		expect(alerts.length).toBeGreaterThan(0);
		let ids = alerts.map((alert) => `${alert.building}@${alert.at}`);
		expect(new Set(ids).size).toBe(ids.length);
		for (let alert of alerts) {
			expect(alert.buildings).toBeGreaterThan(0);
			expect(alert.until).toBeGreaterThan(alert.at);
		}
	});

	test("plants failing in the same hour each send an alert counting their network's shortfall", () => {
		let sim = createSmallWorld({ connections: { electricityImport: 0, waterImport: 0 } });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(DAY);
		sim.takeChanges();
		let world = sim.world;
		let producers = world
			.buildings()
			.filter((building) => building.network !== null && building.residents === 0);
		let network = producers[0]?.network;
		let failed = producers.filter((building) => building.network === network).slice(0, 2);
		expect(failed).toHaveLength(2);
		for (let building of failed) {
			building.outage = { since: world.data.time + 1, until: world.data.time + MONTH };
		}
		sim.advanceTo(world.data.time + HOUR);
		let alerts = sim
			.takeChanges()
			.flatMap((change) => (change.type === "breakdown" ? [change.alert] : []));
		let short = world
			.buildings()
			.filter(
				(building) =>
					building.network === network &&
					building.residents + building.workers > 0 &&
					(building.service.electricity < 1 || building.service.water < 1),
			);
		expect(short.length).toBeGreaterThan(0);
		expect(alerts.map((alert) => alert.building)).toEqual(failed.map((building) => building.id));
		for (let alert of alerts) {
			expect(alert.buildings).toBe(short.length);
			expect(alert.without.electricity).toBe(
				short
					.filter((building) => building.service.electricity < 1)
					.reduce((sum, building) => sum + building.residents, 0),
			);
		}
	});

	test("routes go around a closed segment until its repair is done", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);
		let segment = Object.values(sim.world.data.roads.segments)[0]!;
		let open = segmentMinutes(sim.world, segment);
		segment.outage = { until: sim.world.data.time + DAY };
		expect(segmentMinutes(sim.world, segment)).toBe(Infinity);
		sim.advanceTo(sim.world.data.time + DAY);
		expect(segmentMinutes(sim.world, segment)).toBe(open);
	});

	test("an unfunded maintenance budget wears public buildings faster", () => {
		let rates = (funded: number) => {
			let sim = createSmallWorld({}, { trackChanges: false });
			buildStarterUtilities(sim, layoutStarterCity(sim));
			sim.execute({
				type: "enact-policy",
				actor: sim.player,
				policy: "asset-maintenance/budget",
				parameters: { funded },
			});
			sim.advanceTo(2 * MONTH);
			let account = sim.world.data.governments[sim.player]?.account;
			return sim.world
				.buildings()
				.filter((building) => building.owner === account)
				.map((building) => building.condition?.rate ?? 0);
		};
		let full = rates(1);
		let none = rates(0);
		expect(full.length).toBeGreaterThan(0);
		for (let [index, rate] of none.entries()) expect(rate).toBeGreaterThan(full[index] ?? Infinity);
	});

	test("potholes slow a worn segment's traffic well before it fails", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);
		let segment = Object.values(sim.world.data.roads.segments)[0]!;
		let smooth = segmentMinutes(sim.world, segment);
		segment.condition = { value: 400, at: sim.world.data.time, rate: 0 };
		expect(potholesOf(sim.world, segment).state).toBe("potholed");
		expect(segmentMinutes(sim.world, segment)).toBeGreaterThan(smooth);
	});

	test("an unfunded budget leaves potholes that cost households car repairs paid to businesses", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		sim.world.data.config.settings = { ...sim.world.data.config.settings, opposition: "silent" };
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.execute({
			type: "enact-policy",
			actor: sim.player,
			policy: "asset-maintenance/budget",
			parameters: { funded: 0 },
		});
		sim.advanceTo(12 * MONTH);
		for (let segment of Object.values(sim.world.data.roads.segments)) {
			segment.condition = { value: 300, at: sim.world.data.time, rate: 0 };
		}
		sim.advanceTo(13 * MONTH);
		let { reliability, messages } = sim.diagnostics();
		let { households, businesses } = sim.world.data.city;
		let book = sim.world.data.ledger.current;
		expect(reliability?.potholes.broken).toBeGreaterThan(0);
		expect(reliability?.potholes.carDamage).toBeGreaterThan(0);
		expect(reliability?.works.patched).toBe(0);
		expect(book[households]?.["car-repairs"]).toBe(-reliability!.potholes.carDamage);
		expect(book[businesses]?.["car-repairs"]).toBe(reliability!.potholes.carDamage);
		expect(messages.some((each) => each.id === "reliability.potholes")).toBe(true);
		let invariant = reliabilitySystem.invariants!.find(
			(each) => each.name === "car-repairs-from-households",
		)!;
		expect(invariant.watch(sim.world)(sim.world)).toEqual([]);
	});

	test("a full budget resurfaces potholes away and rebuilds a broken segment as new", () => {
		let sim = streets();
		let [potholed, broken] = Object.values(sim.world.data.roads.segments);
		potholed!.condition = { value: 500, at: sim.world.data.time, rate: 0 };
		broken!.condition = { value: 200, at: sim.world.data.time, rate: 0 };
		sim.advanceTo(2 * MONTH);
		let now = sim.world.data.time;
		expect(conditionAt(potholed!.condition!, now)).toBeGreaterThan(950);
		expect(conditionAt(broken!.condition!, now)).toBeGreaterThan(950);
		let works = sim.diagnostics().reliability?.works;
		expect(works?.resurfaced).toBeGreaterThanOrEqual(2);
		expect(works?.patched).toBe(0);
	});

	test("a partial budget patches only part of a month's wear, so potholes stay", () => {
		let sim = streets(0.5);
		let [potholed] = Object.values(sim.world.data.roads.segments);
		potholed!.condition = { value: 500, at: sim.world.data.time, rate: 0 };
		sim.advanceTo(2 * MONTH);
		let condition = conditionAt(potholed!.condition!, sim.world.data.time);
		expect(condition).toBeGreaterThan(490);
		expect(condition).toBeLessThan(520);
		expect(sim.diagnostics().reliability?.works.patched).toBeGreaterThanOrEqual(1);
	});

	test("original wear patches a fixed amount and resurfaces broken segments, as older saves did", () => {
		let sim = streets(1, "original");
		let [potholed, broken] = Object.values(sim.world.data.roads.segments);
		potholed!.condition = { value: 500, at: sim.world.data.time, rate: 0 };
		broken!.condition = { value: 200, at: sim.world.data.time, rate: 0 };
		sim.advanceTo(2 * MONTH);
		let now = sim.world.data.time;
		expect(conditionAt(potholed!.condition!, now)).toBeGreaterThan(650);
		expect(conditionAt(potholed!.condition!, now)).toBeLessThan(FULL_CONDITION - 250);
		expect(conditionAt(broken!.condition!, now)).toBeGreaterThan(950);
	});

	test("roads wear at half the pace when slow, and faster as the budget falls short", () => {
		let rate = (funded: number, wear: GameSettings["wear"]) => {
			let sim = streets(funded, wear);
			sim.advanceTo(3 * MONTH);
			let [segment] = Object.values(sim.world.data.roads.segments);
			return segment!.condition!.rate;
		};
		let full = rate(1, "on");
		expect(full).toBeGreaterThan(0);
		expect(rate(1, "slow") / full).toBeCloseTo(0.5, 6);
		expect(rate(0.25, "on") / full).toBeCloseTo(7.75, 2);
	});
});
