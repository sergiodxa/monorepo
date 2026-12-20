/**
 * An opening's contract: its steps run in order as the player, a refused step is reported with
 * its code and the rest still run, and the same seed founds the same town every time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { Simulation } from "./engine";
import { applyOpening } from "./opening";

describe("applyOpening", () => {
	test("runs every step and reports a refused one without stopping", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let rejections = applyOpening(sim, [
			{ type: "layout", layout: "starter" },
			{ type: "place-building", building: "no-such-building", x: 1, y: 1 },
			{ type: "set-tax-rate", tax: "business", rate: 0.2 },
		]);

		expect(rejections).toHaveLength(1);
		expect(rejections[0]?.step).toContain("place-building no-such-building");
		expect(sim.world.data.governments[sim.player]?.taxRates.business).toBe(0.2);
	});

	test("founds the same grid town from the same seed", () => {
		let found = () => {
			let sim = Simulation.create({ seed: 7 }, { trackChanges: false });
			let rejections = applyOpening(sim, [{ type: "layout", layout: "grid" }]);
			return { rejections, state: JSON.stringify(sim.snapshot()) };
		};
		let first = found();

		expect(first.rejections).toEqual([]);
		expect(found()).toEqual(first);
	});
});
