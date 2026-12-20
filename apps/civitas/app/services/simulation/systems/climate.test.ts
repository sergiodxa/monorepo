/**
 * Tests for the climate system: the founding draws the first month's weather, each new month
 * draws the next on the `climate` stream, a restored save draws the same months a straight run
 * does, and the page hears of each month's weather once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { MONTH } from "../calendar";
import { BUENOS_AIRES_CLIMATE } from "../climate";
import { Simulation, SYSTEMS } from "../engine";
import { PRESETS } from "../settings";

describe("climate", () => {
	test("the founding draws January's weather", () => {
		let sim = createSmallWorld();

		let { weather } = sim.world.data;
		expect(weather.month).toBe(0);
		expect(weather.rainfall).toBeGreaterThan(0);
		expect(sim.world.data.config.climate).toEqual(BUENOS_AIRES_CLIMATE);
	});

	test("draws each month as it begins, before utilities allocates", () => {
		let sim = createSmallWorld();
		sim.advanceTo(MONTH);
		expect(sim.world.data.weather.month).toBe(1);
		sim.advanceTo(12 * MONTH);
		expect(sim.world.data.weather.month).toBe(0);
		expect(SYSTEMS[0]?.name).toBe("climate");
	});

	test("steady weather is the normal every month", () => {
		let sim = createSmallWorld({ settings: { ...PRESETS.sandbox } });
		sim.advanceTo(6 * MONTH);

		let { weather } = sim.world.data;
		let normal = BUENOS_AIRES_CLIMATE.months[6];
		expect(weather.rainfall).toBeCloseTo(normal?.rainfall ?? 0);
		expect(weather.rainfallAnomaly).toBe(0);
	});

	test("a restored save draws the same months a straight run does", () => {
		let straight = createSmallWorld({}, { trackChanges: false });
		straight.advanceTo(8 * MONTH);
		let first = createSmallWorld({}, { trackChanges: false });
		first.advanceTo(3 * MONTH);
		let resumed = Simulation.restore(first.snapshot(), { trackChanges: false });
		resumed.advanceTo(8 * MONTH);

		expect(resumed.world.data.weather).toEqual(straight.world.data.weather);
	});

	test("reaches the page as one change per month", () => {
		let sim = createSmallWorld();
		sim.takeChanges();
		sim.advanceTo(MONTH);

		let changes = sim.takeChanges().filter((change) => change.type === "weather");
		expect(changes).toEqual([{ type: "weather", weather: sim.world.data.weather }]);
	});
});
