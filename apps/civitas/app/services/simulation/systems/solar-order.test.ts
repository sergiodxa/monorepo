/**
 * Tests for solar in the order supplies run: a fuel-free solar farm runs before diesel and the
 * regional import, so a generator beside surplus solar burns nothing, whatever the build order.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { DAY } from "../calendar";
import { BUILDING_TYPES } from "../catalog";

describe("solar in the supply order", () => {
	test("a solar farm built after the generator still runs first, and the generator idles", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let layout = layoutStarterCity(sim);
		buildStarterUtilities(sim, layout);
		let area = layout.blocks[2]!.area;
		expect(
			isSuccess(
				sim.execute({ type: "place-building", actor: sim.player, building: "solar", ...area }),
			),
		).toBe(true);
		let solar = sim.world.buildings().find((each) => each.type === "solar")!;
		sim.advanceTo(2 * DAY);
		expect(solar.status).toBe("operating");

		let meter = sim.world.data.meter.current;
		expect(sim.world.data.stats.electricity.demand).toBeGreaterThan(0);
		expect(sim.world.data.stats.electricity.demand).toBeLessThan(150);
		expect(meter.dieselLitres?.[solar.owner] ?? 0).toBe(0);
		expect(meter.importedKWh).toBe(0);
	});

	test("the large solar farm is a major work that follows the sun", () => {
		let park = BUILDING_TYPES.solarPark;
		expect(park?.scale).toBe("major");
		expect(park?.capabilities.sunlight).toBe(1);
		expect(park?.capabilities.electricityProduction).toBe(100_000);
		expect(park?.requires).toEqual(["crystalline-pv"]);
	});
});
