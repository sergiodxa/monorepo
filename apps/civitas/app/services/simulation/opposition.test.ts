/**
 * Opposition bills: blocs propose a one-step tax change when the city is short or unpopular,
 * announce it a month ahead, withdraw it once the cause is fixed or countered, and the player
 * may veto a passed one at a cost in approval until two thirds of the seats override it.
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
import { recordFiscalStates } from "./governance";
import { nextSession } from "./legislature";
import { VETO_PENALTY, vetoPenalty } from "./opinion";
import {
	COOLDOWN_MINUTES,
	DEFICIT_CLOSES,
	DISCONTENT_SATISFACTION,
	holdOppositionBusiness,
	NOTICE_MINUTES,
} from "./opposition";
import { PRESETS } from "./settings";

const CITY = "g-ar-caba";

/** A small world whose opposition proposes bills, as a Realistic game's does. */
function opposed(): Simulation {
	let sim = createSmallWorld({}, { trackChanges: false });
	sim.world.data.config.settings = {
		...sim.world.data.config.settings,
		opposition: "proposes",
		wageLevel: "city",
	};
	return sim;
}

/** Sets the city government's approval as residents last judged it. */
function judge(sim: Simulation, approval: number) {
	sim.world.data.opinion.governments[CITY] = { approval, components: {} };
}

/**
 * Closes `closes` months that each took in `net` over a running spending of one million
 * centavos, with `months` of that spending in reserve.
 */
function accounts(sim: Simulation, net: number, months: number, closes = DEFICIT_CLOSES) {
	let city = sim.world.data.governments[CITY];
	let account = city === undefined ? undefined : sim.world.data.accounts[city.account];
	if (city === undefined || account === undefined) throw new TypeError("missing treasury");
	account.balance = months * 1_000_000;
	sim.world.data.ledger.previous[city.account] = {
		"business-tax": 1_000_000 + net,
		payroll: -1_000_000,
	};
	for (let close = 0; close < closes; close++) recordFiscalStates(sim.world);
}

/** Runs the opposition's business at the session `at`. */
function sitAt(sim: Simulation, at: number) {
	sim.world.data.time = at;
	holdOppositionBusiness(sim.world);
}

/** The opposition bills on record, oldest first. */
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

/** The city's business tax rate. */
function businessRate(sim: Simulation) {
	return sim.world.data.governments[CITY]?.taxRates.business ?? 0;
}

/** A city in deficit with two months in reserve, whose government residents half approve. */
function inTheRed(approval = 0.45): Simulation {
	let sim = opposed();
	judge(sim, approval);
	accounts(sim, -100_000, 2);
	return sim;
}

describe("proposals", () => {
	test("a Realistic game's opposition proposes, and Relaxed and Sandbox stay silent", () => {
		expect(PRESETS.realistic.opposition).toBe("proposes");
		expect(PRESETS.relaxed.opposition).toBe("silent");
		expect(PRESETS.sandbox.opposition).toBe("silent");
	});

	test("a city in surplus with a year in reserve, half approved, sees none", () => {
		let sim = opposed();
		judge(sim, 0.5);
		accounts(sim, 100_000, 12);

		sitAt(sim, WEEK);

		expect(oppositionBills(sim)).toEqual([]);
	});

	test("a city in the red is announced a half-point rise of its tax, with its reason, effect and vote a month off", () => {
		let sim = inTheRed();
		let rate = businessRate(sim);

		sitAt(sim, WEEK);

		let bill = only(sim);
		expect(bill).toMatchObject({
			status: "announced",
			sponsor: "moderate-opposition",
			kind: "tax",
			command: { type: "set-tax-rate", actor: CITY, tax: "business" },
			trigger: { kind: "deficit", net: -100_000, spending: 1_000_000, reserve: 2_000_000 },
			effect: { disposableIncome: 0 },
		});
		expect(bill.command.type === "set-tax-rate" && bill.command.rate).toBeCloseTo(rate + 0.005);
		expect(bill.effect?.revenue).toBeGreaterThan(0);
		expect(bill.votesAt).toBeGreaterThanOrEqual(WEEK + NOTICE_MINUTES);
		expect(bill.votesAt - WEEK).toBeLessThan(NOTICE_MINUTES + WEEK);
	});

	test("a single month in deficit proposes nothing; the second in a row does", () => {
		let sim = opposed();
		judge(sim, 0.45);
		accounts(sim, -100_000, 2, 1);

		sitAt(sim, WEEK);
		expect(oppositionBills(sim)).toEqual([]);

		recordFiscalStates(sim.world);
		sitAt(sim, 2 * WEEK);
		expect(only(sim).trigger).toMatchObject({ kind: "deficit", deficitMonths: 2 });
	});

	test("a city in deficit with a year in reserve is not yet heading into the red", () => {
		let sim = opposed();
		judge(sim, 0.45);
		accounts(sim, -100_000, 12);

		sitAt(sim, WEEK);

		expect(oppositionBills(sim)).toEqual([]);
	});

	test("an unpopular government with healthy accounts is announced a half-point cut", () => {
		let sim = opposed();
		judge(sim, 0.3);
		accounts(sim, 100_000, 12);
		let rate = businessRate(sim);

		sitAt(sim, WEEK);

		let bill = only(sim);
		expect(bill).toMatchObject({
			sponsor: "hard-opposition",
			trigger: { kind: "unpopular", approval: 0.3, threshold: 0.4 },
		});
		expect(bill.command.type === "set-tax-rate" && bill.command.rate).toBeCloseTo(rate - 0.005);
	});

	test("an unpopular government in the red is pressed to raise its tax, never to cut it", () => {
		let sim = inTheRed(0.3);

		sitAt(sim, WEEK);

		expect(only(sim)).toMatchObject({
			sponsor: "moderate-opposition",
			trigger: { kind: "deficit" },
		});
	});

	test("one opposition bill at a time per chamber", () => {
		let sim = inTheRed();

		sitAt(sim, WEEK);
		sitAt(sim, 2 * WEEK);

		expect(oppositionBills(sim)).toHaveLength(1);
	});

	test("a game whose opposition stays silent, or played by decree, sees none", () => {
		for (let settings of [
			{ ...PRESETS.realistic, opposition: "silent" as const },
			PRESETS.relaxed,
			PRESETS.sandbox,
		]) {
			let sim = inTheRed();
			sim.world.data.config.settings = settings;

			sitAt(sim, WEEK);

			expect(oppositionBills(sim)).toEqual([]);
		}
	});
});

describe("notice", () => {
	test("fixing the accounts before the vote withdraws the bill as resolved", () => {
		let sim = inTheRed();
		sitAt(sim, WEEK);
		let rate = businessRate(sim);

		accounts(sim, 100_000, 2);
		sitAt(sim, 2 * WEEK);

		expect(only(sim)).toMatchObject({ status: "withdrawn", withdrawal: "resolved" });
		expect(businessRate(sim)).toBe(rate);
	});

	test("the player's own bill on the same tax withdraws it as countered", () => {
		let sim = inTheRed();
		sitAt(sim, WEEK);
		let submitted = sim.submit({ type: "set-tax-rate", actor: CITY, tax: "business", rate: 0.07 });
		if (isFailure(submitted)) throw submitted.error;

		sitAt(sim, 2 * WEEK);

		let [bill] = oppositionBills(sim);
		expect(bill).toMatchObject({ status: "withdrawn", withdrawal: "countered" });
	});
});

/**
 * A city in surplus, half approved, with a fuel tax of `perLitre` in force and residents
 * judging the cost of living at `satisfaction`.
 */
function taxedFuel(perLitre: number, satisfaction: number): Simulation {
	let sim = opposed();
	accounts(sim, 100_000, 12);
	sim.world.data.opinion.governments[CITY] = {
		approval: 0.5,
		components: { affordability: { outcome: 0, expectation: 1, satisfaction } },
	};
	let city = sim.world.data.governments[CITY];
	if (city === undefined) throw new TypeError("missing city");
	city.policies["fuel-pricing"] = {
		policy: "fuel-pricing/tax",
		parameters: { perLitre },
		enactedAt: 0,
	};
	return sim;
}

/** The city's fuel tax per litre, or null with none in force. */
function fuelTax(sim: Simulation): number | null {
	return sim.world.data.governments[CITY]?.policies["fuel-pricing"]?.parameters.perLitre ?? null;
}

describe("policies", () => {
	test("residents unhappy with the cost of living are announced a step off the fuel tax", () => {
		let sim = taxedFuel(0.3, 0.2);

		sitAt(sim, WEEK);

		expect(only(sim)).toMatchObject({
			kind: "law",
			status: "announced",
			command: {
				type: "enact-policy",
				actor: CITY,
				policy: "fuel-pricing/tax",
				parameters: { perLitre: 0.25 },
			},
			trigger: {
				kind: "discontent",
				component: "affordability",
				satisfaction: 0.2,
				threshold: DISCONTENT_SATISFACTION,
				from: 0.3,
				to: 0.25,
			},
		});
	});

	test("residents content with what a policy affects see no bill on it", () => {
		let sim = taxedFuel(0.3, 0.5);

		sitAt(sim, WEEK);

		expect(oppositionBills(sim)).toEqual([]);
	});

	test("a fuel tax already at nothing is proposed for repeal", () => {
		let sim = taxedFuel(0, 0.2);

		sitAt(sim, WEEK);

		expect(only(sim)).toMatchObject({
			command: { type: "repeal-policy", actor: CITY, key: "fuel-pricing" },
			trigger: { kind: "discontent", to: null },
		});
	});

	test("the bill withdraws once residents are content again, or the player moves the policy first", () => {
		let content = taxedFuel(0.3, 0.2);
		sitAt(content, WEEK);
		content.world.data.opinion.governments[CITY]!.components.affordability!.satisfaction = 0.5;
		sitAt(content, 2 * WEEK);

		let moved = taxedFuel(0.3, 0.2);
		sitAt(moved, WEEK);
		moved.world.data.governments[CITY]!.policies["fuel-pricing"]!.parameters.perLitre = 0.1;
		sitAt(moved, 2 * WEEK);

		expect(only(content)).toMatchObject({ status: "withdrawn", withdrawal: "resolved" });
		expect(only(moved)).toMatchObject({ status: "withdrawn", withdrawal: "resolved" });
		expect(fuelTax(moved)).toBe(0.1);
	});

	test("carried under half approval, the step takes effect", () => {
		let sim = taxedFuel(0.3, 0.2);
		sitAt(sim, WEEK);
		let bill = only(sim);
		sim.world.data.opinion.governments[CITY]!.approval = 0.3;

		sitAt(sim, bill.votesAt);
		sitAt(sim, bill.enactsAt ?? 0);

		expect(bill).toMatchObject({ status: "passed", enactedAt: bill.enactsAt });
		expect(fuelTax(sim)).toBe(0.25);
	});

	test("no new bill on a policy for a year after the last one on it was decided", () => {
		let sim = taxedFuel(0.3, 0.2);
		sitAt(sim, WEEK);
		sim.world.data.opinion.governments[CITY]!.components.affordability!.satisfaction = 0.5;
		sitAt(sim, 2 * WEEK);
		sim.world.data.opinion.governments[CITY]!.components.affordability!.satisfaction = 0.2;

		sitAt(sim, 3 * WEEK);
		let during = oppositionBills(sim).length;
		sitAt(sim, 2 * WEEK + COOLDOWN_MINUTES);

		expect(during).toBe(1);
		expect(oppositionBills(sim)).toHaveLength(2);
	});

	test("a policy's value must lie on whole steps", () => {
		let sim = opposed();

		let result = sim.execute({
			type: "enact-policy",
			actor: CITY,
			policy: "fuel-pricing/tax",
			parameters: { perLitre: 0.33 },
		});

		expect(isFailure(result) && result.error.code).toBe("invalid-parameter");
	});
});

describe("votes", () => {
	test("under half approval both opposition blocs carry it 36 to 24, and it takes effect a week later", () => {
		let sim = inTheRed();
		sitAt(sim, WEEK);
		let bill = only(sim);
		let rate = businessRate(sim);

		sitAt(sim, bill.votesAt);

		expect(bill).toMatchObject({ status: "passed", tally: { yes: 36, required: 31 } });
		expect(bill.enactsAt).toBe(nextSession(bill.votesAt));
		expect(businessRate(sim)).toBe(rate);

		sitAt(sim, bill.enactsAt ?? 0);

		expect(bill.enactedAt).toBe(bill.enactsAt);
		expect(businessRate(sim)).toBeCloseTo(rate + 0.005);
	});

	test("over both blocs' thresholds only its sponsor's 20 seats back it, and it fails", () => {
		let sim = inTheRed(0.7);
		sitAt(sim, WEEK);
		let bill = only(sim);

		sitAt(sim, bill.votesAt);

		expect(bill).toMatchObject({ status: "failed", tally: { yes: 20, required: 31 } });
	});
});

describe("vetoes", () => {
	/** A city whose chamber passed a tax rise that has not yet taken effect. */
	function passed(): { sim: Simulation; bill: Bill } {
		let sim = inTheRed();
		sitAt(sim, WEEK);
		let bill = only(sim);
		sitAt(sim, bill.votesAt);
		return { sim, bill };
	}

	test("a veto holds while the opposition has under two thirds of the seats, and costs approval for a year", () => {
		let { sim, bill } = passed();
		let rate = businessRate(sim);
		let override = bill.enactsAt ?? 0;

		let vetoed = sim.execute({ type: "veto-bill", actor: CITY, bill: bill.id });
		if (isFailure(vetoed)) throw vetoed.error;
		expect(bill).toMatchObject({ status: "vetoed", overrideVotesAt: override });
		expect(vetoPenalty(sim.world, CITY)).toBeCloseTo(VETO_PENALTY);

		sitAt(sim, override);

		expect(bill).toMatchObject({ status: "sustained", override: { yes: 36, required: 40 } });
		expect(businessRate(sim)).toBe(rate);
		sim.world.data.time = bill.vetoedAt ?? 0;
		sim.world.data.time += YEAR / 2;
		expect(vetoPenalty(sim.world, CITY)).toBeCloseTo(VETO_PENALTY / 2);
		sim.world.data.time += YEAR / 2;
		expect(vetoPenalty(sim.world, CITY)).toBe(0);
	});

	test("an opposition holding two thirds of the seats overrides the veto", () => {
		let { sim, bill } = passed();
		let chamber = sim.world.data.chambers["c-ar-caba"];
		if (chamber === undefined) throw new TypeError("missing chamber");
		chamber.blocs = chamber.blocs.map((bloc) => ({
			...bloc,
			seats: { governing: 18, "moderate-opposition": 24, "hard-opposition": 18 }[bloc.id] ?? 0,
		}));
		let rate = businessRate(sim);
		let vetoed = sim.execute({ type: "veto-bill", actor: CITY, bill: bill.id });
		if (isFailure(vetoed)) throw vetoed.error;

		sitAt(sim, bill.overrideVotesAt ?? 0);

		expect(bill).toMatchObject({ status: "overridden", override: { yes: 42, required: 40 } });
		expect(businessRate(sim)).toBeCloseTo(rate + 0.005);
	});

	test("only a passed opposition bill not yet in effect can be vetoed", () => {
		let sim = inTheRed();
		sitAt(sim, WEEK);
		let bill = only(sim);

		let refused = sim.execute({ type: "veto-bill", actor: CITY, bill: bill.id });

		expect(isFailure(refused) && refused.error.code).toBe("not-vetoable");
	});
});

describe("cooldown", () => {
	test("no new bill on a tax for a year after the last one on it was decided", () => {
		let sim = inTheRed(0.7);
		sitAt(sim, WEEK);
		let bill = only(sim);
		sitAt(sim, bill.votesAt);
		expect(bill.status).toBe("failed");

		sitAt(sim, bill.votesAt + WEEK);
		expect(oppositionBills(sim)).toHaveLength(1);

		let after = nextSession(bill.votesAt + COOLDOWN_MINUTES);
		sim.world.data.time = after;
		accounts(sim, -100_000, 2);
		sitAt(sim, after);
		expect(oppositionBills(sim)).toHaveLength(2);
	});
});

describe("the city's taxes in turn", () => {
	test("after a bill on business tax, the next ones change the property tax's bands one at a time", () => {
		let sim = inTheRed(0.7);
		let taxes: string[] = [];
		for (let round = 0; round < 3; round++) {
			let at = nextSession(sim.world.data.time + COOLDOWN_MINUTES);
			accounts(sim, -100_000, 2);
			sitAt(sim, round === 0 ? WEEK : at);
			let bill = oppositionBills(sim).at(-1);
			if (bill === undefined) throw new TypeError("no opposition bill");
			sitAt(sim, bill.votesAt);
			if (bill.command.type === "set-tax-rate") taxes.push(bill.command.tax);
		}
		expect(taxes).toEqual(["business", "property1", "property2"]);
	});
});

describe("in a running game", () => {
	test("a well-run city sees none in two years", () => {
		let sim = opposed();
		buildStarterUtilities(sim, layoutStarterCity(sim));

		sim.advanceTo(2 * YEAR);

		expect(oppositionBills(sim)).toEqual([]);
	});

	/**
	 * A starter city that pays `amount` out under `reason` in the middle of each of its first
	 * `months` months, its land premiums reaching the treasury as the surplus these cases describe.
	 */
	function spending(reason: string, amount: number, months: number): Simulation {
		let sim = opposed();
		sim.world.data.config.settings.landIncome = "spendable";
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let account = sim.world.data.governments[CITY]?.account ?? "";
		for (let month = 0; month < months; month++) {
			sim.advanceTo(month * MONTH + MONTH / 2);
			sim.world.transfer(account, sim.world.data.city.external, amount, reason);
		}
		return sim;
	}

	test("a city building something every month from a healthy surplus sees none in a year", () => {
		let sim = spending("construction", 4_000_000, 12);

		sim.advanceTo(YEAR + WEEK);

		expect(oppositionBills(sim)).toEqual([]);
		expect(sim.world.data.governance.fiscal[CITY]).toMatchObject({
			deficitMonths: 0,
			emergency: false,
		});
	});

	test("a city overspending on running costs hears of a rise after two closes, has it enacted within five months, and recovers once it stops", () => {
		let sim = opposed();
		sim.world.data.config.settings.landIncome = "spendable";
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let account = sim.world.data.governments[CITY]?.account ?? "";
		let rate = businessRate(sim);
		let first: Bill | undefined;

		for (let week = 1; sim.time < 5 * MONTH; week++) {
			let month = Math.floor(sim.time / MONTH);
			sim.advanceTo(Math.min(week * WEEK, 5 * MONTH));
			if (Math.floor(sim.time / MONTH) > month && month < 5) {
				sim.world.transfer(account, sim.world.data.city.external, 5_000_000, "wages");
			}
			first ??= structuredClone(oppositionBills(sim)[0]);
		}

		expect(first).toMatchObject({
			status: "announced",
			trigger: { kind: "deficit", deficitMonths: 2 },
		});
		let [bill] = oppositionBills(sim);
		expect(bill).toMatchObject({ sponsor: "moderate-opposition", status: "passed" });
		expect(businessRate(sim)).toBeCloseTo(rate + 0.005);

		let low = sim.world.balance(account);
		sim.advanceTo(9 * MONTH);
		expect(sim.world.balance(account)).toBeGreaterThan(low);
	});
});
