/**
 * Tests for Argentina's political geography as a founded world carries it: which government
 * holds which power, so a command that requires policing, ports or commuter rail is refused
 * to the city and reserved to the nation or the metropolitan rail authority.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { ARGENTINA } from "./scenario";

describe("ARGENTINA", () => {
	test("the player government lacks policing, ports and commuter rail", () => {
		let sim = createSmallWorld();
		let player = sim.world.data.governments[sim.player];

		expect(sim.player).toBe("g-ar-caba");
		expect(player?.powers).not.toContain("policing");
		expect(player?.powers).not.toContain("ports");
		expect(player?.powers).not.toContain("commuter-rail");
	});

	test("the nation holds policing and ports", () => {
		let nation = createSmallWorld().world.data.governments["g-ar"];

		expect(nation?.powers).toEqual(expect.arrayContaining(["policing", "ports"]));
	});

	test("commuter rail belongs to an authority the city and the province share", () => {
		let world = createSmallWorld().world;
		let rail = world.data.governments["g-ar-amba-rail"];

		expect(rail?.powers).toEqual(["commuter-rail"]);
		expect(rail?.members).toEqual(["g-ar-caba", "g-ar-ba"]);
		expect(world.data.accounts[rail?.account ?? ""]).toMatchObject({
			balance: 0,
			unbounded: false,
		});
		let holders = ARGENTINA.governments.filter((government) =>
			government.powers.includes("commuter-rail"),
		);
		expect(holders.map((government) => government.id)).toEqual(["g-ar-amba-rail"]);
	});
});
