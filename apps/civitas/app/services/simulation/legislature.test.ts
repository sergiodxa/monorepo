/**
 * Chambers and bills: the player's tax rates, laws and borrowing wait for the chamber's weekly
 * vote, opposition blocs follow the executive's approval, the chair breaks ties, and a game
 * played by decree applies every command at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Simulation } from "./engine";
import type { Chamber } from "./legislature";

import { WEEK } from "./calendar";
import { EMERGENCY_RESERVE_MONTHS } from "./governance";
import { carries, holdSession, votesOn } from "./legislature";
import { PRESETS } from "./settings";

const CITY = "g-ar-caba";

const RAISE = { type: "set-tax-rate", actor: CITY, tax: "business", rate: 0.06 } as const;

/** Two blocs of equal size, so every split between them ties. */
const EVEN: Chamber = {
	id: "c-even",
	government: CITY,
	executive: "governing",
	chair: "governing",
	blocs: [
		{ id: "governing", seats: 10, supportThreshold: 0 },
		{ id: "opposition", seats: 10, supportThreshold: 0.6 },
	],
};

/** Sets the city government's approval as residents last judged it. */
function judge(sim: Simulation, approval: number) {
	sim.world.data.opinion.governments[CITY] = { approval, components: {} };
}

/**
 * Leaves the city's treasury with `months` of last month's spending in reserve, after a month
 * that spent everything it took in.
 */
function reserves(sim: Simulation, months: number) {
	let city = sim.world.data.governments[CITY];
	let account = city === undefined ? undefined : sim.world.data.accounts[city.account];
	if (city === undefined || account === undefined) throw new TypeError("missing treasury");
	account.unbounded = false;
	account.balance = months * 1_000_000;
	sim.world.data.ledger.previous[city.account] = { "business-tax": 1_000_000, payroll: -1_000_000 };
}

/** The city's business tax rate. */
function businessRate(sim: Simulation) {
	return sim.world.data.governments[CITY]?.taxRates.business;
}

describe("votes", () => {
	test("an opposition bloc supports the executive at or above its threshold", () => {
		expect(votesOn(EVEN, 0.6)[1]).toEqual({
			bloc: "opposition",
			seats: 10,
			yes: true,
			reason: "approval-met",
			approval: 0.6,
			threshold: 0.6,
		});
		expect(votesOn(EVEN, 0.59)[1]).toMatchObject({ yes: false, reason: "approval-short" });
		expect(votesOn(EVEN, 0)[0]).toMatchObject({ yes: true, reason: "executive" });
	});

	test("the chair's bloc breaks a tied vote", () => {
		let votes = votesOn(EVEN, 0.2);

		expect(carries(EVEN, "tax", votes)).toEqual({
			passed: true,
			yes: 10,
			required: 11,
			tieBroken: true,
		});
		expect(carries({ ...EVEN, chair: "opposition" }, "tax", votes).passed).toBe(false);
	});

	test("a constitutional reform needs two thirds of the seats", () => {
		let chamber: Chamber = {
			...EVEN,
			blocs: [
				{ id: "governing", seats: 12, supportThreshold: 0 },
				{ id: "opposition", seats: 6, supportThreshold: 0.6 },
			],
		};
		let votes = votesOn(chamber, 0);

		expect(carries(chamber, "constitutional", votes)).toMatchObject({ passed: true, required: 12 });
		chamber.blocs[0] = { id: "governing", seats: 11, supportThreshold: 0 };
		expect(carries(chamber, "constitutional", votesOn(chamber, 0)).passed).toBe(false);
	});
});

describe("bills", () => {
	test("a tax rate waits for the session, and passes with the moderate opposition behind it", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		judge(sim, 0.5);

		let submitted = sim.submit(RAISE);
		if (isFailure(submitted)) throw submitted.error;
		let id = submitted.data.bill ?? "";
		expect(businessRate(sim)).toBe(0.05);
		expect(sim.world.data.bills[id]).toMatchObject({ kind: "tax", status: "pending" });

		holdSession(sim.world);

		expect(sim.world.data.bills[id]).toMatchObject({
			status: "passed",
			tally: { yes: 44, required: 31 },
		});
		expect(businessRate(sim)).toBe(0.06);
	});

	test("fails when approval falls below every opposition bloc's threshold", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		judge(sim, 0.4);
		let submitted = sim.submit(RAISE);
		if (isFailure(submitted)) throw submitted.error;

		holdSession(sim.world);

		let bill = sim.world.data.bills[submitted.data.bill ?? ""];
		expect(bill?.status).toBe("failed");
		expect(bill?.votes?.map((vote) => vote.reason)).toEqual([
			"executive",
			"approval-short",
			"approval-short",
		]);
		expect(businessRate(sim)).toBe(0.05);
	});

	test("the weekly session votes the bills sent since the last one", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let submitted = sim.submit(RAISE);
		if (isFailure(submitted)) throw submitted.error;

		sim.advanceTo(WEEK);

		expect(sim.world.data.bills[submitted.data.bill ?? ""]?.status).toBe("passed");
	});

	test("a passed bill the world no longer allows lapses with the command's refusal", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let submitted = sim.submit(RAISE);
		if (isFailure(submitted)) throw submitted.error;
		let city = sim.world.data.governments[CITY];
		if (city === undefined) throw new TypeError("missing city");
		city.powers = city.powers.filter((power) => power !== "taxation");

		holdSession(sim.world);

		expect(sim.world.data.bills[submitted.data.bill ?? ""]).toMatchObject({
			status: "lapsed",
			refusal: { code: "unauthorized" },
		});
	});

	test("a pending bill names its session, and a failed one when it can be voted again", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		judge(sim, 0.2);
		let submitted = sim.submit(RAISE);
		if (isFailure(submitted)) throw submitted.error;
		let id = submitted.data.bill ?? "";
		expect(sim.world.data.bills[id]?.votesAt).toBe(WEEK);

		sim.advanceTo(WEEK);

		expect(sim.world.data.bills[id]).toMatchObject({
			status: "failed",
			votesAt: WEEK,
			nextVoteAt: 2 * WEEK,
		});
	});

	test("a city running out of money passes taxes and loans at any approval, and laws by approval", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		judge(sim, 0.1);
		reserves(sim, EMERGENCY_RESERVE_MONTHS - 1);
		let tax = sim.submit(RAISE);
		let law = sim.submit({
			type: "enact-policy",
			actor: CITY,
			policy: "utility-tariffs/cross-subsidy",
		});
		if (isFailure(tax) || isFailure(law)) throw new TypeError("refused");

		holdSession(sim.world);

		let bills = sim.world.data.bills;
		expect(bills[tax.data.bill ?? ""]?.status).toBe("passed");
		expect(bills[tax.data.bill ?? ""]?.votes?.[1]).toMatchObject({
			bloc: "moderate-opposition",
			yes: true,
			reason: "fiscal-emergency",
			emergency: { reserve: 2_000_000, spending: 1_000_000, net: 0 },
		});
		expect(bills[law.data.bill ?? ""]?.status).toBe("failed");
		expect(businessRate(sim)).toBe(0.06);
	});

	test("a treasury with enough in reserve is in no emergency", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		judge(sim, 0.1);
		reserves(sim, EMERGENCY_RESERVE_MONTHS);
		let tax = sim.submit(RAISE);
		if (isFailure(tax)) throw tax.error;

		holdSession(sim.world);

		expect(sim.world.data.bills[tax.data.bill ?? ""]?.status).toBe("failed");
	});

	test("the same command waits for one vote at a time", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		expect(isSuccess(sim.submit(RAISE))).toBe(true);

		let again = sim.submit(RAISE);

		expect(isFailure(again) && again.error.code).toBe("bill-pending");
	});

	test("a policy enacted by decree applies at once", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let submitted = sim.submit({
			type: "enact-policy",
			actor: CITY,
			policy: "street-utilities/along-streets",
		});

		expect(isSuccess(submitted) && submitted.data.bill).toBeUndefined();
		expect(sim.world.data.governments[CITY]?.policies["street-utilities"]?.policy).toBe(
			"street-utilities/along-streets",
		);
	});

	test("a game played by decree applies tax rates at once", () => {
		let sim = createSmallWorld({ settings: { ...PRESETS.realistic, legislature: "decree" } });

		let submitted = sim.submit(RAISE);

		expect(isSuccess(submitted) && submitted.data.bill).toBeUndefined();
		expect(businessRate(sim)).toBe(0.06);
	});
});
