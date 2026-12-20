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
import { buildWatersidePump } from "../layouts";
import { emptyMeter } from "../world";

import { minutesBetweenRuns } from "./utilities";

describe("utilities", () => {
	test("a generator on the regional road adds its output to the supply and cuts imports", () => {
		let plain = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(plain);
		let powered = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(powered, layoutStarterCity(powered));

		plain.advanceTo(DAY);
		powered.advanceTo(DAY);

		let imports = plain.world.data.config.connections.electricityImport;
		expect(plain.world.data.stats.electricity.supply).toBe(imports);
		expect(powered.world.data.stats.electricity.supply).toBe(imports + 400);
		expect(powered.world.data.stats.electricity.imported).toBe(0);
		expect(powered.world.data.stats.water.produced).toBe(150);
	});

	test("a pump without power pumps nothing", () => {
		let sim = createSmallWorld({ connections: { electricityImport: 0 } }, { trackChanges: false });
		layoutStarterCity(sim);
		expect(isSuccess(buildWatersidePump(sim))).toBe(true);

		sim.advanceTo(DAY);

		expect(sim.world.data.stats.water.produced).toBe(0);
	});

	test("an hourly run meters every minute since the last one, whatever the tick", () => {
		expect(minutesBetweenRuns(60)).toBe(HOUR);
		expect(minutesBetweenRuns(30)).toBe(HOUR);
		expect(minutesBetweenRuns(120)).toBe(2 * HOUR);
		expect(minutesBetweenRuns(90)).toBe(3 * HOUR);
	});

	test("half-hour ticks bill the same volumes as hourly ticks", () => {
		let meters = [60, 30].map((minutesPerTick) => {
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
});
