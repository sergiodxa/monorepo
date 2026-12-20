/**
 * Revenue sharing: a rule pays every share of the collector's pooled taxes, through named pools
 * by coefficient, and a share owed to a borrower in arrears on a guaranteed loan pays its lender
 * first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { RevenueSharingRule } from "./sharing";

import { MONTH } from "./calendar";
import { takeLoan } from "./debt";
import { toCentavos } from "./money";
import { COPARTICIPACION } from "./scenario";
import { settleSharing } from "./sharing";

const NATION = "g-ar";
const CITY = "g-ar-caba";
const PROVINCE = "g-ar-ba";

/** A world whose nation booked `pool` centavos of income tax in the month just closed. */
function closedMonth(pool: number) {
	let sim = createSmallWorld({}, { trackChanges: false });
	let nation = sim.world.data.governments[NATION];
	if (nation === undefined) throw new Error("the scenario has a nation");
	sim.world.data.ledger.previous = { [nation.account]: { "income-tax": pool } };
	return sim;
}

/** What `government` was paid under revenue sharing this month. */
function shared(sim: ReturnType<typeof closedMonth>, government: string): number {
	let account = sim.world.data.governments[government]?.account ?? "";
	return sim.world.data.ledger.current[account]?.["revenue-sharing"] ?? 0;
}

describe("settleSharing", () => {
	test("pays primary shares directly and divides named pools by their coefficients", () => {
		let pool = toCentavos(1_000_000);
		let sim = closedMonth(pool);

		settleSharing(sim.world, COPARTICIPACION);

		expect(shared(sim, CITY)).toBe(Math.round(pool * 0.0295));
		expect(shared(sim, PROVINCE)).toBe(
			Math.round(Math.round(pool * 0.5466) * 0.1993) + Math.round(Math.round(pool * 0.02) * 0.785),
		);
	});

	test("pays no more than the pool, the collector keeping what goes to no one on the map", () => {
		let pool = toCentavos(250_000);
		let sim = closedMonth(pool);
		let rule: RevenueSharingRule = {
			id: "even",
			collector: NATION,
			taxes: ["income"],
			primary: [
				{ to: CITY, share: 0.5 },
				{ to: "elsewhere", share: 0.5 },
			],
		};

		settleSharing(sim.world, rule);

		expect(shared(sim, CITY)).toBe(pool / 2);
		let nation = sim.world.data.governments[NATION]?.account ?? "";
		expect(sim.world.data.ledger.current[nation]?.["revenue-sharing"]).toBe(-pool / 2);
	});

	test("a guaranteed loan in arrears is paid from the borrower's share before it can spend it", () => {
		let sim = closedMonth(toCentavos(1_000_000));
		let city = sim.world.data.governments[CITY];
		if (city === undefined) throw new Error("the scenario has a city");
		let loan = takeLoan(sim.world, city, toCentavos(10_000), 12, "shared-revenue");
		sim.world.transfer(
			city.account,
			sim.world.data.city.external,
			sim.world.balance(city.account),
			"test",
		);
		loan.arrears = toCentavos(5000);

		settleSharing(sim.world, COPARTICIPACION);

		expect(loan.arrears).toBe(0);
		expect(sim.world.data.ledger.current[city.account]?.["debt-guarantee"]).toBe(-toCentavos(5000));
		expect(sim.world.balance(city.account)).toBe(shared(sim, CITY) - toCentavos(5000));
	});
});

describe("a shared-tax game", () => {
	test("each month the city receives its share of the income tax the nation collected there", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let nation = sim.world.data.governments[NATION]?.account ?? "";
		let city = sim.world.data.governments[CITY]?.account ?? "";

		sim.advanceTo(2 * MONTH);

		let collected = sim.world.data.ledger.previous;
		expect(collected[city]?.["income-tax"]).toBeUndefined();
		expect(collected[city]?.["business-tax"]).toBeGreaterThan(0);
		expect(collected[city]?.["revenue-sharing"]).toBeGreaterThan(0);
		expect(collected[nation]?.["revenue-sharing"]).toBeLessThan(0);
	});
});
