/**
 * Tests for claims and advances: the specification's worked examples settle exactly, no
 * coordination rule pays above the charge, group totals equal their episodes, and advances
 * repay oldest first, accrue interest only when asked, and are written off on time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Coordination, ReceivableVintage } from "./claims";

import {
	collectInstalments,
	COORDINATION_RULES,
	settleClaim,
	settleGroup,
	splitBalance,
} from "./claims";

describe("settleClaim", () => {
	test("settles the healthcare specification's examples under a 1,000 public limit", () => {
		let examples = [
			{ charge: 800, privateLimit: null, expected: [0, 800, 0] },
			{ charge: 1_500, privateLimit: null, expected: [0, 1_000, 500] },
			{ charge: 1_500, privateLimit: 700, expected: [700, 800, 0] },
			{ charge: 1_500, privateLimit: 300, expected: [300, 1_000, 200] },
			{ charge: 1_500, privateLimit: 1_500, expected: [1_500, 0, 0] },
		];
		for (let { charge, privateLimit, expected } of examples) {
			let settled = settleClaim({ charge, privateLimit, publicLimit: 1_000 }, "private-primary");
			expect([settled.privatePays, settled.publicPays, settled.balance]).toEqual(expected);
		}
	});

	test("public-primary pays from the public plan first", () => {
		let settled = settleClaim(
			{ charge: 1_500, privateLimit: 700, publicLimit: 1_000 },
			"public-primary",
		);
		expect(settled).toEqual({ privatePays: 500, publicPays: 1_000, balance: 0 });
	});

	test("a rule that leaves a plan out never charges it", () => {
		let claim = { charge: 1_500, privateLimit: 700, publicLimit: 1_000 };
		expect(settleClaim(claim, "public-only")).toEqual({
			privatePays: 0,
			publicPays: 1_000,
			balance: 500,
		});
		expect(settleClaim(claim, "private-only")).toEqual({
			privatePays: 700,
			publicPays: 0,
			balance: 800,
		});
	});

	test("never pays above the charge, nor leaves a negative balance, under any rule", () => {
		let random = createRandom("claims");
		for (let draw = 0; draw < 2_000; draw++) {
			let claim = {
				charge: Math.floor(random.next() * 5_000),
				privateLimit: random.next() < 0.3 ? null : Math.floor(random.next() * 3_000),
				publicLimit: random.next() < 0.1 ? null : Math.floor(random.next() * 3_000),
			};
			for (let rule of COORDINATION_RULES) {
				let settled = settleClaim(claim, rule);
				expect(settled.privatePays + settled.publicPays + settled.balance).toBe(claim.charge);
				for (let part of Object.values(settled)) {
					expect(Number.isInteger(part) && part >= 0).toBe(true);
				}
			}
		}
	});
});

describe("settleGroup", () => {
	test("sums insured and uninsured episodes, each settled once", () => {
		let totals = settleGroup(
			{ episodes: 10, privatelyInsured: 4, charge: 1_500, privateLimit: 700, publicLimit: 1_000 },
			"private-primary",
		);

		expect(totals).toEqual({
			charged: 15_000,
			privatePays: 4 * 700,
			publicPays: 4 * 800 + 6 * 1_000,
			balance: 6 * 500,
		});
	});

	test("never counts more insured episodes than there are", () => {
		let totals = settleGroup(
			{ episodes: 2, privatelyInsured: 5, charge: 100, privateLimit: 100, publicLimit: 0 },
			"private-primary" satisfies Coordination,
		);
		expect(totals.privatePays).toBe(200);
		expect(totals.charged).toBe(200);
	});
});

describe("splitBalance", () => {
	test("households pay what they can afford now; the state advances the rest", () => {
		expect(splitBalance(500, 200)).toEqual({ paidNow: 200, advanced: 300 });
		expect(splitBalance(500, 900)).toEqual({ paidNow: 500, advanced: 0 });
		expect(splitBalance(500, -10)).toEqual({ paidNow: 0, advanced: 500 });
	});
});

describe("collectInstalments", () => {
	let terms = { affordableShare: 0.1, monthlyInterest: 0, writeOffMonths: 120 };

	test("repays the oldest advances first, up to the affordable share of income", () => {
		let vintages: ReceivableVintage[] = [
			{ issued: 3, outstanding: 400 },
			{ issued: 5, outstanding: 1_000 },
		];
		let result = collectInstalments(vintages, 6_000, terms, 10);

		expect(result.repaid).toBe(600);
		expect(result.vintages).toEqual([{ issued: 5, outstanding: 800 }]);
		expect(result.interest).toBe(0);
		expect(result.writtenOff).toBe(0);
	});

	test("writes off what is still owed when a vintage reaches its write-off age", () => {
		let result = collectInstalments([{ issued: 0, outstanding: 1_000 }], 1_000, terms, 120);

		expect(result.repaid).toBe(100);
		expect(result.writtenOff).toBe(900);
		expect(result.vintages).toEqual([]);
	});

	test("accrues interest before collecting when the terms charge it", () => {
		let result = collectInstalments(
			[{ issued: 0, outstanding: 1_000 }],
			0,
			{ ...terms, monthlyInterest: 0.01 },
			1,
		);

		expect(result.interest).toBe(10);
		expect(result.vintages).toEqual([{ issued: 0, outstanding: 1_010 }]);
	});

	test("every centavo owed ends repaid, written off or still outstanding", () => {
		let random = createRandom("advances");
		let vintages: ReceivableVintage[] = [];
		let issued = 0;
		let repaid = 0;
		let writtenOff = 0;
		let interest = 0;
		let charging = { affordableShare: 0.05, monthlyInterest: 0.004, writeOffMonths: 24 };
		for (let month = 0; month < 120; month++) {
			let amount = Math.floor(random.next() * 3_000);
			vintages.push({ issued: month, outstanding: amount });
			issued += amount;
			let result = collectInstalments(
				vintages,
				Math.floor(random.next() * 20_000),
				charging,
				month,
			);
			vintages = result.vintages;
			repaid += result.repaid;
			writtenOff += result.writtenOff;
			interest += result.interest;
		}
		let outstanding = vintages.reduce((sum, vintage) => sum + vintage.outstanding, 0);

		expect(repaid + writtenOff + outstanding).toBe(issued + interest);
	});
});
