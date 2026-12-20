/**
 * Public debt: loans are priced by the borrower's debt service against its revenue, repaid in
 * level instalments that clear them exactly, and an instalment the borrower cannot pay becomes
 * arrears without creating money. The borrow and repay commands go through the same checks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Simulation } from "./engine";
import type { Government } from "./types";

import { MONTH } from "./calendar";
import {
	instalmentFor,
	MARKET_BASE_RATE,
	MAX_SPREAD,
	quoteLoan,
	serviceLoan,
	takeLoan,
	TERM_LIMITS,
} from "./debt";
import { toCentavos } from "./money";

/** The player's city government, with a year of steady revenue on record. */
function city(sim: Simulation, monthlyRevenue = toCentavos(1_000_000)): Government {
	let government = sim.world.data.governments[sim.world.data.player.government];
	if (government === undefined) throw new Error("the scenario has a player government");
	sim.world.data.debt.revenue[government.id] = Array.from({ length: 12 }, () => monthlyRevenue);
	return government;
}

/** The sum of every account's balance, which no transfer changes. */
function money(sim: Simulation): number {
	return Object.values(sim.world.data.accounts).reduce((sum, account) => sum + account.balance, 0);
}

describe("instalmentFor", () => {
	test("clears the principal over the term at the rate, and splits it evenly with no interest", () => {
		expect(instalmentFor(1200, 0, 12)).toBe(100);
		let principal = toCentavos(1_000_000);
		let payment = instalmentFor(principal, 0.12, 360);
		expect(payment).toBe(Math.ceil((principal * 0.01) / (1 - 1.01 ** -360)));
	});
});

describe("quoteLoan", () => {
	test("charges the base rate plus a spread that grows with debt service over revenue", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let government = city(sim);
		let small = quoteLoan(sim.world.data, government.id, toCentavos(100_000), 120);
		let large = quoteLoan(sim.world.data, government.id, toCentavos(10_000_000), 120);
		expect(small.rate).toBeGreaterThan(MARKET_BASE_RATE);
		expect(large.rate).toBeGreaterThan(small.rate);
		expect(large.serviceShare).toBeGreaterThan(small.serviceShare);
	});

	test("charges the highest spread to a government with no revenue on record", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let quote = quoteLoan(sim.world.data, "g-ar-ba", toCentavos(1000), 12);
		expect(quote.rate).toBe(MARKET_BASE_RATE + MAX_SPREAD);
	});
});

describe("debt service", () => {
	test("a 30-year loan pays out once and is repaid exactly, interest and principal booked apart", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let government = city(sim);
		let { external } = sim.world.data.city;
		sim.world.transfer(external, government.account, toCentavos(2_000_000), "test");
		let total = money(sim);
		let start = sim.world.balance(government.account);
		let loan = takeLoan(sim.world, government, toCentavos(500_000), 360);
		expect(sim.world.balance(government.account)).toBe(start + loan.principal);

		let interest = 0;
		let principal = 0;
		for (let month = 0; month < 360; month++) {
			let before = { ...sim.world.data.ledger.current[government.account] };
			serviceLoan(sim.world, loan);
			let after = sim.world.data.ledger.current[government.account] ?? {};
			interest += (before.interest ?? 0) - (after.interest ?? 0);
			principal += (before.principal ?? 0) - (after.principal ?? 0);
		}

		expect(sim.world.data.debt.loans).toEqual({});
		expect(principal).toBe(loan.principal);
		expect(interest).toBeGreaterThan(0);
		expect(sim.world.balance(government.account)).toBe(
			start + loan.principal - interest - principal,
		);
		expect(money(sim)).toBe(total);
	});

	test("an instalment the treasury cannot pay becomes arrears and creates no money", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let government = city(sim);
		let loan = takeLoan(sim.world, government, toCentavos(100_000), 24);
		sim.world.transfer(
			government.account,
			sim.world.data.city.external,
			sim.world.balance(government.account),
			"test",
		);
		let total = money(sim);
		let owed = loan.outstanding;

		serviceLoan(sim.world, loan);

		expect(loan.arrears).toBe(loan.instalment);
		expect(loan.outstanding).toBe(owed + Math.round((owed * loan.rate) / 12));
		expect(money(sim)).toBe(total);
		expect(sim.world.balance(government.account)).toBe(0);

		sim.world.transfer(
			sim.world.data.city.external,
			government.account,
			toCentavos(1_000_000),
			"test",
		);
		serviceLoan(sim.world, loan);
		expect(loan.arrears).toBe(0);
	});

	test("the public-finance system services loans each month and records revenue", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let government = city(sim);
		sim.world.data.debt.revenue = {};
		let loan = takeLoan(sim.world, government, toCentavos(10_000), 12);

		sim.advanceTo(MONTH);

		expect(sim.world.data.debt.loans[loan.id]?.outstanding).toBeLessThan(loan.principal);
		expect(sim.world.data.debt.revenue[government.id]).toHaveLength(1);
		expect(sim.world.data.ledger.previous[government.account]?.interest).toBeLessThan(0);
	});

	test("each month's revenue record reaches the page", () => {
		let sim = createSmallWorld();
		let government = sim.world.data.player.government;
		sim.takeChanges();
		sim.advanceTo(MONTH);
		let change = sim
			.takeChanges()
			.find((entry) => entry.type === "debt-revenue" && entry.government === government);
		expect(change).toEqual({
			type: "debt-revenue",
			government,
			revenue: sim.world.data.debt.revenue[government],
		});
	});
});

describe("borrow and repay commands", () => {
	test("borrowing pays the amount into the treasury and records the loan", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let government = city(sim);
		let start = sim.world.balance(government.account);
		let result = sim.execute({
			type: "borrow",
			actor: government.id,
			amount: 50_000,
			termMonths: 60,
		});
		expect(isSuccess(result)).toBe(true);
		expect(sim.world.balance(government.account)).toBe(start + toCentavos(50_000));
		expect(Object.values(sim.world.data.debt.loans)).toMatchObject([
			{ borrower: government.id, principal: toCentavos(50_000), termMonths: 60 },
		]);
	});

	test("refuses a bad amount or term, borrowing in arrears, and an unknown loan, each by code", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let government = city(sim);
		let actor = government.id;
		let loan = takeLoan(sim.world, government, toCentavos(1000), 12);
		let codes = [
			sim.execute({ type: "borrow", actor, amount: 0, termMonths: 60 }),
			sim.execute({ type: "borrow", actor, amount: 10, termMonths: TERM_LIMITS.max + 1 }),
			sim.execute({ type: "repay", actor, loan: "l-missing", amount: 10 }),
			sim.execute({ type: "repay", actor: "g-ar-ba", loan: loan.id, amount: 10 }),
		];
		loan.arrears = 1;
		codes.push(sim.execute({ type: "borrow", actor, amount: 10, termMonths: 12 }));
		expect(codes.map((result) => (isFailure(result) ? result.error.code : "accepted"))).toEqual([
			"invalid-loan",
			"invalid-loan",
			"unknown-loan",
			"unknown-loan",
			"in-arrears",
		]);
	});

	test("a loan guaranteed by shared revenue costs less, and only a recipient can pledge it", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let government = city(sim);
		let amount = toCentavos(1_000_000);
		let plain = quoteLoan(sim.world.data, government.id, amount, 120);
		let pledged = quoteLoan(sim.world.data, government.id, amount, 120, "shared-revenue");
		expect(pledged.rate).toBeLessThan(plain.rate);

		let borrow = (actor: string) =>
			sim.execute({
				type: "borrow",
				actor,
				amount: 1000,
				termMonths: 12,
				guarantee: "shared-revenue",
			});
		expect(isSuccess(borrow(government.id))).toBe(true);
		let refused = borrow("g-ar-amba-rail");
		expect(isFailure(refused) && refused.error.code).toBe("invalid-loan");
	});

	test("repaying in full takes the loan off the books", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let government = city(sim);
		let loan = takeLoan(sim.world, government, toCentavos(1000), 12);
		let result = sim.execute({ type: "repay", actor: government.id, loan: loan.id, amount: 5000 });
		expect(isSuccess(result)).toBe(true);
		expect(sim.world.data.debt.loans).toEqual({});
		expect(sim.world.data.ledger.current[government.account]?.principal).toBe(-toCentavos(1000));
	});
});
