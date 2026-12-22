/**
 * Opposition demands: a building for a service that left people unserved for months, proposed
 * where the city can pay for it, its money set aside once passed and spent at its site unless the
 * player builds first, and a maintenance law after long neglect that stays fixed for a year.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Simulation } from "./engine";
import type { Bill } from "./legislature";

import { MONTH, WEEK, YEAR } from "./calendar";
import { executeCommand } from "./commands";
import {
	DEMAND_GRACE_MINUTES,
	DEMAND_MONTHS,
	FULL_MAINTENANCE,
	NEGLECT_MONTHS,
	pressureKey,
	recordPressures,
} from "./demands";
import { recordFiscalStates } from "./governance";
import { billKind, submitCommand } from "./legislature";
import { holdOppositionBusiness } from "./opposition";

const CITY = "g-ar-caba";

/** A starter city whose opposition proposes, with `reserve` centavos and residents' approval at 0.45. */
function opposed(reserve = 50_000_000): Simulation {
	let sim = createSmallWorld({}, { trackChanges: false });
	sim.world.data.config.settings = { ...sim.world.data.config.settings, opposition: "proposes" };
	buildStarterUtilities(sim, layoutStarterCity(sim));
	sim.world.data.opinion.governments[CITY] = { approval: 0.45, components: {} };
	let account = treasury(sim);
	sim.world.data.accounts[account] = {
		...sim.world.data.accounts[account],
		balance: reserve,
	} as never;
	sim.world.data.ledger.previous[account] = { "business-tax": 1_100_000, payroll: -1_000_000 };
	recordFiscalStates(sim.world);
	return sim;
}

/** The city government's account. */
function treasury(sim: Simulation): string {
	return sim.world.data.governments[CITY]?.account ?? "";
}

/** Leaves `unserved` of 1,000 pupils without a seat, and closes `months` months that way. */
function pupilsUnserved(sim: Simulation, unserved: number, months = DEMAND_MONTHS) {
	sim.world.data.stats.education = {
		...sim.world.data.stats.education,
		students: 1_000,
		enrolled: 1_000 - unserved,
		unmet: { unreached: unserved, full: 0 },
	};
	for (let month = 0; month < months; month++) recordPressures(sim.world);
}

/** Runs the opposition's business at the session `at`. */
function sitAt(sim: Simulation, at: number) {
	sim.world.data.time = at;
	holdOppositionBusiness(sim.world);
}

/** The opposition bills on record. */
function oppositionBills(sim: Simulation): Bill[] {
	return Object.values(sim.world.data.bills).filter((bill) => bill.sponsor !== undefined);
}

/** The only opposition bill on record. */
function only(sim: Simulation): Bill {
	let bills = oppositionBills(sim);
	expect(bills).toHaveLength(1);
	let [bill] = bills;
	if (bill === undefined) throw new TypeError("no opposition bill");
	return bill;
}

/** A demand for a school, carried and its money set aside. */
function setAsideDemand(): { sim: Simulation; bill: Bill } {
	let sim = opposed();
	pupilsUnserved(sim, 400);
	sitAt(sim, WEEK);
	let bill = only(sim);
	sitAt(sim, bill.votesAt);
	sitAt(sim, bill.enactsAt ?? 0);
	return { sim, bill };
}

describe("building demands", () => {
	test("a city leaving 40% of pupils without a seat for three months is demanded a school near its residents", () => {
		let sim = opposed();
		pupilsUnserved(sim, 400);

		sitAt(sim, WEEK);

		let bill = only(sim);
		expect(bill).toMatchObject({
			status: "announced",
			kind: "law",
			command: { type: "place-building", actor: CITY, building: "school" },
			trigger: { kind: "unserved", service: "school", unserved: 400, total: 1_000, months: 3 },
			demand: { service: "school", building: "school", capacity: 300 },
		});
		expect(bill.demand?.cost).toBeGreaterThan(0);
		expect(bill.effect?.revenue).toBeLessThan(0);
	});

	test("a hamlet with 40 of its 100 pupils unseated is demanded no 300-seat school", () => {
		let sim = opposed();
		sim.world.data.stats.education = {
			...sim.world.data.stats.education,
			students: 100,
			enrolled: 60,
			unmet: { unreached: 40, full: 0 },
		};
		for (let month = 0; month < DEMAND_MONTHS; month++) recordPressures(sim.world);

		sitAt(sim, WEEK);

		expect(oppositionBills(sim)).toEqual([]);
	});

	test("two months of shortfall, or a shortfall under a tenth, bring no demand", () => {
		let early = opposed();
		pupilsUnserved(early, 400, DEMAND_MONTHS - 1);
		sitAt(early, WEEK);
		expect(oppositionBills(early)).toEqual([]);

		let small = opposed();
		pupilsUnserved(small, 80);
		sitAt(small, WEEK);
		expect(oppositionBills(small)).toEqual([]);
	});

	test("a city that could not pay for it and keep four months in reserve is demanded nothing", () => {
		let sim = opposed(200_000);
		pupilsUnserved(sim, 400);

		sitAt(sim, WEEK);

		expect(oppositionBills(sim)).toEqual([]);
	});

	test("a game with a silent opposition counts no pressure", () => {
		let sim = opposed();
		sim.world.data.config.settings = { ...sim.world.data.config.settings, opposition: "silent" };
		pupilsUnserved(sim, 400);

		expect(sim.world.data.governance.streaks[pressureKey(CITY, "school")]).toBeUndefined();
	});

	test("a school the player is already building withdraws the demand as resolved", () => {
		let sim = opposed();
		pupilsUnserved(sim, 250);
		sitAt(sim, WEEK);
		let bill = only(sim);
		let school = Object.values(sim.world.data.buildings)[0];
		if (school === undefined) throw new TypeError("no building");
		sim.world.data.buildings["b-going-up"] = {
			...school,
			id: "b-going-up",
			type: "school",
			status: "construction",
		};

		sitAt(sim, 2 * WEEK);

		expect(bill).toMatchObject({ status: "withdrawn", withdrawal: "resolved" });
	});

	test("once carried its cost is set aside, past the player's veto, and built at its site after three months", () => {
		let { sim, bill } = setAsideDemand();
		let cost = bill.demand?.cost ?? 0;
		let account = treasury(sim);
		let before = sim.world.balance(account);

		expect(bill.status).toBe("passed");
		expect(bill.demand).toMatchObject({ setAside: cost, buildsAt: expect.any(Number) });
		expect(sim.world.balance(`set-aside-${CITY}`)).toBe(cost);
		let veto = executeCommand(sim.world, { type: "veto-bill", actor: CITY, bill: bill.id });
		expect(isFailure(veto) && veto.error.code).toBe("not-vetoable");

		sitAt(sim, (bill.demand?.buildsAt ?? 0) - WEEK);
		expect(bill.enactedAt).toBeUndefined();
		let schools = () =>
			Object.values(sim.world.data.buildings).filter((building) => building.type === "school");
		expect(schools()).toEqual([]);

		sitAt(sim, bill.demand?.buildsAt ?? 0);

		expect(bill.demand?.settled).toBe("built");
		expect(schools()).toHaveLength(1);
		expect(schools()[0]).toMatchObject(bill.demand?.site ?? {});
		expect(sim.world.balance(`set-aside-${CITY}`)).toBe(0);
		expect(sim.world.balance(account)).toBe(before);
	});

	test("a school the player places anywhere in the three months meets it, and the money returns", () => {
		let { sim, bill } = setAsideDemand();
		let account = treasury(sim);
		let held = sim.world.balance(account);
		let site = bill.demand?.site ?? { x: 0, y: 0 };
		let placed = executeCommand(sim.world, {
			type: "place-building",
			actor: CITY,
			building: "school",
			...site,
		});
		expect(isFailure(placed)).toBe(false);
		let paid = held - sim.world.balance(account);

		sitAt(sim, bill.enactsAt ?? (bill.demand?.buildsAt ?? 0) - DEMAND_GRACE_MINUTES + WEEK);

		expect(bill.demand?.settled).toBe("met");
		expect(bill.enactedAt).toBeDefined();
		expect(sim.world.balance(account)).toBe(held - paid + (bill.demand?.cost ?? 0));
	});
});

describe("maintenance law", () => {
	/** A city budgeting 30% of maintenance, which needed a million centavos and got 300,000, for `months`. */
	function neglected(months = NEGLECT_MONTHS): Simulation {
		let sim = opposed();
		let city = sim.world.data.governments[CITY];
		if (city === undefined) throw new TypeError("no city");
		city.policies["asset-maintenance"] = {
			policy: "asset-maintenance/budget",
			parameters: { funded: 0.3 },
			enactedAt: 0,
		};
		sim.world.data.ledger.previous[treasury(sim)] = {
			...sim.world.data.ledger.previous[treasury(sim)],
			maintenance: -300_000,
		};
		for (let month = 0; month < months; month++) recordPressures(sim.world);
		return sim;
	}

	test("six months of a budget leaving 70% unpaid brings a law funding all of it", () => {
		let sim = neglected();

		sitAt(sim, WEEK);

		expect(only(sim)).toMatchObject({
			status: "announced",
			kind: "law",
			command: { type: "enact-policy", actor: CITY, policy: FULL_MAINTENANCE },
			trigger: { kind: "neglect", paid: 300_000, needed: 1_000_000, months: 6 },
			effect: { revenue: -700_000 },
		});
	});

	test("five months bring none", () => {
		let sim = neglected(NEGLECT_MONTHS - 1);

		sitAt(sim, WEEK);

		expect(oppositionBills(sim)).toEqual([]);
	});

	test("once in force it is fixed for a year: changing it takes a vote until then, and a decree after", () => {
		let sim = neglected();
		sitAt(sim, WEEK);
		let bill = only(sim);
		sitAt(sim, bill.votesAt);
		sitAt(sim, bill.enactsAt ?? 0);
		let budget = {
			type: "enact-policy" as const,
			actor: CITY,
			policy: "asset-maintenance/budget",
			parameters: { funded: 0.3 },
		};

		expect(sim.world.data.governments[CITY]?.policies["asset-maintenance"]?.policy).toBe(
			FULL_MAINTENANCE,
		);
		expect(bill.fixedUntil).toBe((bill.enactedAt ?? 0) + YEAR);
		expect(billKind(sim.world, budget)).toBe("law");
		let sent = submitCommand(sim.world, budget);
		expect(!isFailure(sent) && sent.data.bill).toEqual(expect.any(String));

		sim.world.data.time = (bill.fixedUntil ?? 0) + MONTH;
		expect(billKind(sim.world, budget)).toBeNull();
	});
});
