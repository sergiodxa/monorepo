/**
 * The debt panel's figures and forms, run against a real simulation: the quote matches what the
 * engine lends at, and the borrow and repay commands the forms make are accepted and mirrored.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Command } from "~/app/services/simulation/commands";

import { Simulation } from "~/app/services/simulation/engine";

import { canPledge, debtOf, quoteFor, readBorrow, readRepay } from "./borrowing";
import { applyChanges, createView } from "./view";

/** A form holding the given fields. */
function form(fields: Record<string, string>): FormData {
	let data = new FormData();
	for (let [name, value] of Object.entries(fields)) data.set(name, value);
	return data;
}

/** A new city, its mirror, and a way to run a command and mirror what it changed. */
function city() {
	let simulation = Simulation.create({ seed: "borrowing-test", width: 48, height: 32 });
	let view = createView(simulation.snapshot());
	return {
		view,
		advance: (steps: number) => {
			simulation.advance(steps);
			applyChanges(view, simulation.takeChanges());
			return simulation.snapshot();
		},
		run: (command: Command) => {
			let result = simulation.execute(command);
			applyChanges(view, simulation.takeChanges());
			return result;
		},
	};
}

describe("borrowing", () => {
	test("owes nothing in a new city", () => {
		expect(debtOf(city().view)).toEqual({ loans: [], outstanding: 0, monthly: 0, arrears: 0 });
	});

	test("borrows at the rate the panel quoted and mirrors the loan", () => {
		let { view, run } = city();
		let quote = quoteFor(view, 100_000, 120);

		let result = run(readBorrow(form({ amount: "100000", termMonths: "120" }), view.player));
		let debt = debtOf(view);

		expect(result.status).toBe("success");
		expect(debt.loans).toHaveLength(1);
		expect(debt.outstanding).toBe(100_000);
		expect(debt.monthly).toBe(quote?.instalment);
		expect(Math.round((debt.loans[0]?.rate ?? 0) * 1000) / 10).toBe(quote?.ratePercent);
	});

	test("pledging shared revenue quotes a lower rate and backs the loan with it", () => {
		let { view, run } = city();
		let plain = quoteFor(view, 100_000, 120);
		let pledged = quoteFor(view, 100_000, 120, "shared-revenue");

		let result = run(
			readBorrow(
				form({ amount: "100000", termMonths: "120", guarantee: "shared-revenue" }),
				view.player,
			),
		);

		expect(canPledge(view)).toBe(true);
		expect(pledged?.ratePercent).toBeLessThan(plain?.ratePercent ?? 0);
		expect(result.status).toBe("success");
		expect(debtOf(view).loans[0]?.guarantee).toBe("shared-revenue");
		expect(debtOf(view).monthly).toBe(pledged?.instalment);
	});

	test("keeps each government's revenue record as months close", () => {
		let { view, advance } = city();

		let state = advance(24 * 40);

		expect(Object.keys(state.debt.revenue).length).toBeGreaterThan(0);
		expect(view.debt.revenue).toEqual(state.debt.revenue);
	});

	test("repaying a loan in full takes it off the panel", () => {
		let { view, run } = city();
		run(readBorrow(form({ amount: "50000", termMonths: "12" }), view.player));
		let loan = debtOf(view).loans[0]?.id ?? "";

		let result = run(readRepay(form({ loan, amount: "50000" }), view.player));

		expect(result.status).toBe("success");
		expect(debtOf(view).loans).toEqual([]);
	});

	test("quotes nothing for an amount that is not positive", () => {
		expect(quoteFor(city().view, 0, 120)).toBeNull();
	});
});
