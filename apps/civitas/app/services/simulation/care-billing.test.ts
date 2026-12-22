/**
 * Tests for care billing: a month's treated care is charged once and split between plans and
 * households under the policies in force, what households cannot pay is advanced and repaid in
 * instalments, and no money is created on the way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld, moneySupply } from "~/app/test/simulation";

import type { CareService } from "./care";

import { MONTH } from "./calendar";
import { CARE_SERVICE_ORDER } from "./care";
import { billCare } from "./care-billing";
import { executeCommand } from "./commands";
import { ARGENTINA } from "./scenario";

/** Ten consultations and one operation, and nothing else. */
function someEpisodes(): Record<CareService, number> {
	let episodes = Object.fromEntries(CARE_SERVICE_ORDER.map((service) => [service, 0]));
	return { ...episodes, consultation: 10, surgery: 1 } as Record<CareService, number>;
}

/** A small world with only the given policies enacted by the player, and its clinic's account. */
function worldWith(policies: string[]) {
	let simulation = createSmallWorld({}, { scenario: { ...ARGENTINA, policies: [] } });
	let world = simulation.world;
	let actor = world.data.player.government;
	for (let policy of policies) executeCommand(world, { type: "enact-policy", actor, policy });
	world.data.time = 3 * MONTH;
	return { simulation, world, clinic: world.data.city.businesses };
}

describe("billCare", () => {
	test("with no policy in force, private plans and households pay and the rest goes unpaid", () => {
		let { world, clinic } = worldWith([]);
		let { claims, advances } = billCare(world, someEpisodes(), new Map([[clinic, 1]]), []);

		expect(claims.charged).toBe(10 * 4_000 + 500_000);
		expect(claims.publicPays).toBe(0);
		expect(claims.advanced).toBe(0);
		expect(advances).toEqual([]);
		expect(claims.privatePays + claims.paidNow + claims.unpaid).toBe(claims.charged);
	});

	test("public insurance pays its share, and the state advances what households cannot pay", () => {
		let { simulation, world, clinic } = worldWith([
			"health-coverage/universal-public-insurance",
			"health-advances/recoverable-advances",
		]);
		let before = moneySupply(simulation);
		let { claims, advances } = billCare(world, someEpisodes(), new Map([[clinic, 1]]), []);

		expect(claims.publicPays).toBeGreaterThan(0);
		expect(claims.unpaid).toBe(0);
		expect(
			claims.privatePays + claims.publicPays + claims.paidNow + claims.advanced + claims.unpaid,
		).toBe(claims.charged);
		expect(claims.owed).toBe(advances.reduce((sum, vintage) => sum + vintage.outstanding, 0));
		expect(moneySupply(simulation)).toBe(before);
	});

	test("advances older than the write-off age are written off", () => {
		let { world, clinic } = worldWith(["health-advances/recoverable-advances"]);
		world.data.time = 200 * MONTH;
		let none = Object.fromEntries(CARE_SERVICE_ORDER.map((service) => [service, 0]));
		let { claims, advances } = billCare(
			world,
			none as Record<CareService, number>,
			new Map([[clinic, 1]]),
			[{ issued: 10, outstanding: 50_000 }],
		);

		expect(claims.writtenOff + claims.repaid).toBe(50_000);
		expect(advances).toEqual([]);
	});
});
