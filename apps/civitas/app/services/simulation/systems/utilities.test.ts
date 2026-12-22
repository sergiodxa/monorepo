/**
 * Tests for electricity and water distribution: plants beside a road feed the regional network,
 * imports cover only the deficit, pumps depend on power, and the meter bills the same volumes
 * whatever the tick length.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { DAY, HOUR, MONTH } from "../calendar";
import { BUILDING_TYPES } from "../catalog";
import { BUENOS_AIRES_CLIMATE, normalWeather } from "../climate";
import { Simulation } from "../engine";
import { BUENOS_AIRES_RIVER, firmRiverAllowance } from "../hydrology";
import { buildWatersidePump } from "../layouts";
import { BACKUP_HOURS, backupHoursLeft } from "../reliability";
import { DEFAULT_SETTINGS } from "../settings";
import { networkKind } from "../utility-networks";
import { firmWaterShare } from "../water-sources";
import { emptyMeter } from "../world";

import { checkRepeatedHours } from "./utilities";

describe("utilities", () => {
	test("lines lose a share of what they carry, and a radial street's lines are single points of failure", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(2 * MONTH);
		let report = sim.diagnostics().utilities.find((entry) => entry.utility === "electricity");
		let regional = report?.components.find((component) => component.regional);
		expect(regional?.losses).toBeGreaterThan(0);
		expect(regional?.losses).toBeLessThan((regional?.demand ?? 0) * 0.1);
		expect(regional?.bridges.length).toBeGreaterThan(0);
		let segments = sim.world.data.utilities.electricity.segments;
		for (let id of regional?.bridges ?? []) expect(segments[id]).toBeDefined();
	});

	test("a feeder past its capacity leaves the buildings beyond it short, and Why? names it", () => {
		let feeder = networkKind("electricity").designs[0];
		if (feeder === undefined) throw new Error("Electricity has no feeder design");
		let capacity = feeder.capacity;
		feeder.capacity = 1;
		try {
			let sim = createSmallWorld({}, { trackChanges: false });
			buildStarterUtilities(sim, layoutStarterCity(sim));
			sim.advanceTo(2 * MONTH);
			let report = sim.diagnostics().utilities.find((entry) => entry.utility === "electricity");
			let regional = report?.components.find((component) => component.regional);
			let [first] = regional?.full ?? [];
			expect(first).toBeDefined();
			let services = sim.world.buildings().map((building) => building.service.electricity);
			expect(Math.min(...services)).toBeLessThan(1);
			expect(Math.max(...services)).toBe(1);
			expect(sim.diagnostics().messages).toContainEqual({
				id: "utility.at-capacity",
				params: expect.objectContaining({
					utility: "electricity",
					segment: first,
					design: "transmission-line",
				}),
			});
			let held = (regional?.produced ?? 0) + (regional?.importCapacity ?? 0);
			let reaching = (regional?.demand ?? 0) * (regional?.served ?? 0) + (regional?.losses ?? 0);
			expect(sim.world.data.stats.electricity.supply).toBeCloseTo(reaching, 6);
			expect(sim.world.data.stats.electricity.supply).toBeLessThan(held);
		} finally {
			feeder.capacity = capacity;
		}
	});

	test("a full line already at the largest design has Why? ask for a second line", () => {
		let designs = networkKind("electricity").designs;
		let capacities = designs.map((design) => design.capacity);
		for (let design of designs) design.capacity = 1;
		try {
			let sim = createSmallWorld({}, { trackChanges: false });
			buildStarterUtilities(sim, layoutStarterCity(sim));
			sim.advanceTo(2 * MONTH);
			let ids = sim.diagnostics().messages.map((each) => each.id);
			expect(ids).toContain("utility.at-largest");
			expect(ids).not.toContain("utility.at-capacity");
		} finally {
			designs.forEach((design, index) => {
				design.capacity = capacities[index] ?? design.capacity;
			});
		}
	});

	test("a steady city solves its components again only on the hours their inputs move", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(2 * MONTH);
		let hours = 0;
		let solving = 0;
		for (let hour = 1; hour <= 72; hour++) {
			sim.advanceTo(2 * MONTH + hour * HOUR);
			let reports = sim.diagnostics().utilities;
			expect(reports.length).toBe(2);
			hours += 1;
			if (reports.some((report) => report.solved > 0)) solving += 1;
		}
		expect(hours).toBe(72);
		expect(solving).toBeLessThan(hours / 4);
		let { electricity, water } = sim.world.data.stats;
		expect(electricity.satisfaction).toBeGreaterThan(0);
		expect(water.satisfaction).toBeGreaterThan(0);
	});

	test("an hour that reads the same as the last books what solving it afresh books", () => {
		let sim = createSmallWorld(
			{ settings: { ...DEFAULT_SETTINGS, oilMarket: "steady" } },
			{ trackChanges: false },
		);
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(2 * MONTH);
		let demands = new Set<number>();
		for (let hour = 1; hour <= 12; hour++) {
			let fresh = Simulation.restore(sim.snapshot(), { trackChanges: false });
			for (let world of [sim.world, fresh.world]) {
				if (hour === 5) {
					world.data.weather = { ...world.data.weather, temperature: 35 };
				}
				if (hour === 9) {
					let home = world.buildings().find((building) => building.residents > 0);
					if (home !== undefined) home.residents += 40;
				}
			}
			sim.advanceTo(2 * MONTH + hour * HOUR);
			fresh.advanceTo(2 * MONTH + hour * HOUR);
			expect(sim.world.data.meter).toEqual(fresh.world.data.meter);
			expect(sim.world.data.stats.electricity).toEqual(fresh.world.data.stats.electricity);
			expect(sim.world.data.stats.water).toEqual(fresh.world.data.stats.water);
			demands.add(sim.world.data.stats.electricity.demand);
		}
		expect(demands.size).toBe(3);
	});

	test("hours repeated across a change of the region's connections book what fresh solves book", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(2 * MONTH);
		let differences = checkRepeatedHours(sim.world);
		sim.advance(6);
		sim.world.data.config.connections = {
			...sim.world.data.config.connections,
			electricityImport: 0,
		};
		sim.advance(6);

		expect(differences).toEqual([]);
	});

	test("a line laid apart from the grid solves nothing again and serves what a fresh load does", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(2 * MONTH + HOUR);
		let design = networkKind("electricity").designs[0]?.id ?? "";
		let corner = [1, 2, 3].map((x) => ({ x, y: 1 }));
		sim.world.setUtilities("electricity", corner, design, sim.player);
		let loaded = Simulation.restore(sim.snapshot(), { trackChanges: false });

		sim.advanceTo(2 * MONTH + 2 * HOUR);
		loaded.advanceTo(2 * MONTH + 2 * HOUR);
		let electricity = sim
			.diagnostics()
			.utilities.find((report) => report.utility === "electricity");
		expect(electricity?.solved).toBe(0);
		let services = (world: typeof sim.world) =>
			[...world.buildings()].map((building) => [building.id, building.service]);
		expect(services(sim.world)).toEqual(services(loaded.world));
		expect(sim.world.data.stats.electricity).toEqual(loaded.world.data.stats.electricity);
	});

	test("a generator on the regional road adds its output to the supply behind the cheaper import", () => {
		let plain = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(plain);
		let powered = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(powered, layoutStarterCity(powered));

		plain.advanceTo(DAY);
		powered.advanceTo(DAY);

		let imports = plain.world.data.config.connections.electricityImport;
		expect(plain.world.data.stats.electricity.supply).toBe(imports);
		expect(powered.world.data.stats.electricity.supply).toBe(imports + 400);
		let { demand, imported } = powered.world.data.stats.electricity;
		expect(imported).toBeGreaterThanOrEqual(Math.min(imports, demand));
		expect(powered.world.data.stats.water.produced).toBe(150);
	});

	test("river pumps past the river's dry-month allowance count only for their share of it", () => {
		let months = BUENOS_AIRES_CLIMATE.months.map((month) => ({ ...month, rainfall: 0 }));
		let sim = createSmallWorld(
			{ climate: { ...BUENOS_AIRES_CLIMATE, months } },
			{ trackChanges: false },
		);
		layoutStarterCity(sim);
		let firm = firmRiverAllowance(BUENOS_AIRES_RIVER, months, MONTH / DAY);
		let pumps = Math.ceil(firm / 150) + 1;
		for (let count = 0; count < pumps; count++) {
			expect(isSuccess(buildWatersidePump(sim))).toBe(true);
		}
		sim.advanceTo(2 * MONTH);
		let built = sim.world.buildings().filter((building) => building.type === "waterPump");
		expect(built.filter((building) => building.status === "operating")).toHaveLength(pumps);

		let share = firmWaterShare(sim.world);

		for (let pump of built) expect(share(pump)).toBeCloseTo(firm / (pumps * 150), 6);
		expect(share(built[0]!)).toBeLessThan(1);
	});

	test("a pump without power pumps nothing", () => {
		let sim = createSmallWorld({ connections: { electricityImport: 0 } }, { trackChanges: false });
		layoutStarterCity(sim);
		expect(isSuccess(buildWatersidePump(sim))).toBe(true);

		sim.advanceTo(DAY);

		expect(sim.world.data.stats.water.produced).toBe(0);
	});

	test("a clinic keeps its power from backup for 72 hours a month, burning bought fuel", () => {
		let sim = createSmallWorld({ connections: { electricityImport: 0 } }, { trackChanges: false });
		let area = layoutStarterCity(sim).blocks[2]!.area;
		sim.execute({ type: "place-building", actor: sim.player, building: "clinic", ...area });
		let clinic = sim.world.buildings().find((building) => building.type === "clinic")!;
		let before = sim.world.balance(clinic.owner);

		sim.advanceTo(DAY);
		expect(clinic.service.electricity).toBe(1);
		expect(clinic.backup?.hours).toBe(24);
		expect(sim.world.balance(clinic.owner)).toBeLessThan(before);

		expect(backupHoursLeft(clinic, sim.world.data.time)).toBe(BACKUP_HOURS - 24);

		sim.advanceTo(4 * DAY);
		expect(clinic.backup?.hours).toBe(72);
		expect(backupHoursLeft(clinic, sim.world.data.time)).toBe(0);
		expect(clinic.service.electricity).toBe(0);

		sim.advanceTo(10 * DAY);
		expect(clinic.service.electricity).toBe(0);
	});

	test("a clinic's backup hours return with the next month and its power with them", () => {
		let sim = createSmallWorld({ connections: { electricityImport: 0 } }, { trackChanges: false });
		let area = layoutStarterCity(sim).blocks[2]!.area;
		sim.execute({ type: "place-building", actor: sim.player, building: "clinic", ...area });
		let clinic = sim.world.buildings().find((building) => building.type === "clinic")!;

		sim.advanceTo(MONTH - HOUR);
		expect(clinic.service.electricity).toBe(0);
		expect(backupHoursLeft(clinic, sim.world.data.time)).toBe(0);

		sim.advanceTo(MONTH + HOUR);
		expect(clinic.service.electricity).toBe(1);
		expect(backupHoursLeft(clinic, sim.world.data.time)).toBeLessThan(BACKUP_HOURS);
		expect(backupHoursLeft(clinic, sim.world.data.time)).toBeGreaterThan(BACKUP_HOURS - 3);
	});

	test("half-hour ticks bill the same volumes as hourly ticks", () => {
		let meters = ([60, 30] as const).map((minutesPerTick) => {
			let sim = createSmallWorld({ minutesPerTick }, { trackChanges: false });
			layoutStarterCity(sim);
			sim.advanceTo(20 * DAY);
			return sim.world.data.meter;
		});

		expect(meters[0]?.current.importedKWh).toBeGreaterThan(0);
		expect(meters[1]).toEqual(meters[0]);
	});

	test("utilities closes each billing month for the economy and starts the next from zero", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);
		sim.advanceTo(MONTH - HOUR);
		let measured = structuredClone(sim.world.data.meter.current);
		sim.advanceTo(MONTH);

		let { closed, current } = sim.world.data.meter;
		expect(closed.month).toBe(1);
		expect(closed.importedKWh).toBeGreaterThan(measured.importedKWh);
		expect(current).toEqual(emptyMeter());
	});

	test("a solar farm makes more in summer and less in winter than its rated mean", () => {
		let output = (month: number) => {
			let sim = createSmallWorld(
				{ connections: { electricityImport: 0 } },
				{ trackChanges: false },
			);
			buildStarterUtilities(sim, layoutStarterCity(sim));
			for (let building of sim.world.buildings()) {
				if (building.type === "generator") building.type = "solar";
			}
			sim.world.data.weather = normalWeather(BUENOS_AIRES_CLIMATE, month);
			sim.advanceTo(HOUR);
			return sim.world.data.stats.electricity.produced;
		};

		let rated = BUILDING_TYPES.solar?.capabilities.electricityProduction ?? 0;
		expect(output(0)).toBeGreaterThan(rated);
		expect(output(6)).toBeLessThan(rated);
	});

	test("a hot month raises power and water demand, a cold one leaves them at their rating", () => {
		let demand = (temperature: number) => {
			let sim = createSmallWorld({}, { trackChanges: false });
			buildStarterUtilities(sim, layoutStarterCity(sim));
			sim.advanceTo(3 * MONTH);
			sim.world.data.weather = { ...normalWeather(BUENOS_AIRES_CLIMATE, 0), temperature };
			sim.advanceTo(3 * MONTH + HOUR);
			let { electricity, water } = sim.world.data.stats;
			return { electricity: electricity.demand, water: water.demand };
		};

		let hot = demand(28);
		let cold = demand(12);
		expect(hot.electricity).toBeGreaterThan(cold.electricity);
		expect(hot.water).toBeGreaterThan(cold.water);
	});
});
