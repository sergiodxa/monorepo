/**
 * Tests for renewal: a public building whose renovation repays itself is listed for approval
 * and left alone, and the automatic policy renovates it at the month's close instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { MONTH } from "../calendar";
import { DEFAULT_SETTINGS } from "../settings";

/** A city whose government built a solar farm in 2029, a year before tracking panels arrive. */
function solarBefore2030() {
	let sim = createSmallWorld(
		{ settings: { ...DEFAULT_SETTINGS, startYear: 2029 }, startingFunds: 1_000_000 },
		{ trackChanges: false },
	);
	sim.execute({ type: "place-building", actor: sim.player, building: "solar", x: 2, y: 12 });
	let solar = sim.world.buildings().find((building) => building.type === "solar")!;
	return { sim, solar };
}

describe("renewal", () => {
	test("lists a public building worth renovating with its cost and saving, and waits", () => {
		let { sim, solar } = solarBefore2030();
		sim.advanceTo(6 * MONTH);
		expect(sim.diagnostics().renewal).toEqual([]);

		sim.advanceTo(13 * MONTH);
		let [candidate] = sim.diagnostics().renewal;
		expect(candidate).toMatchObject({
			building: solar.id,
			kind: "solar",
			adds: ["tracking-bifacial-pv"],
		});
		expect(candidate!.yearlySaving * 10).toBeGreaterThan(candidate!.cost);
		expect(solar.technology).not.toContain("tracking-bifacial-pv");
		expect(sim.diagnostics().messages.map((each) => each.id)).toContain("renewal.worth-it");
	});

	test("the automatic policy renovates every listed building at the month's close", () => {
		let { sim, solar } = solarBefore2030();
		sim.execute({ type: "enact-policy", actor: sim.player, policy: "asset-renewal/automatic" });
		sim.advanceTo(13 * MONTH);
		expect(solar.technology).toContain("tracking-bifacial-pv");
		expect(sim.diagnostics().renewal).toEqual([]);
	});
});
