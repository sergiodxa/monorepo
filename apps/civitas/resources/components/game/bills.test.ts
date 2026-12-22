/**
 * The legislature as the page words it: bills sorted by where they stand, a pending law shown
 * beside its mechanism, every vote with its reason, the opposition's case and the veto's price,
 * the projected election, and a notice for each bill announced or decided.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Bill, Chamber } from "~/app/services/simulation/legislature";

import { MONTH, WEEK } from "~/app/services/simulation/calendar";
import { Simulation } from "~/app/services/simulation/engine";

import {
	approvalRows,
	billNotices,
	billStatus,
	billTitle,
	electionLines,
	oppositionReason,
	pendingFor,
	pendingLines,
	playerBills,
	readBillCommand,
	vetoTerms,
	voteRows,
} from "./bills";
import { localeFor } from "./language";
import { createView } from "./view";

const SPANISH = localeFor("es");

/** A fresh view whose player answers to a 60-seat chamber of three blocs. */
function viewWithChamber() {
	let view = createView(
		Simulation.create({ seed: "bills-test", width: 32, height: 24 }).snapshot(),
	);
	let chamber: Chamber = {
		id: "c-1",
		government: view.player,
		executive: "governing",
		chair: "governing",
		blocs: [
			{ id: "governing", seats: 24, supportThreshold: 0 },
			{ id: "moderate-opposition", seats: 20, supportThreshold: 0.5, emergencySupport: true },
			{ id: "hard-opposition", seats: 16, supportThreshold: 0.65 },
		],
		elections: {
			everyMonths: 24,
			nextAt: 3 * MONTH,
			classes: [],
			voteWeights: {},
			projection: {
				at: 3 * MONTH,
				approval: 0.46,
				renewed: 30,
				blocs: [{ bloc: "governing", share: 0.46, won: 10, lost: 12, seats: 22 }],
			},
			last: null,
		},
	};
	view.chambers = { [chamber.id]: chamber };
	let rates = view.governments[view.player]?.taxRates;
	if (rates !== undefined) rates.business = 0.045;
	return { view, chamber };
}

/** A bill of the player's chamber, voted at the first session. */
function bill(fields: Partial<Bill> & Pick<Bill, "id" | "status" | "command">): Bill {
	return { chamber: "c-1", kind: "tax", submittedAt: 0, votesAt: WEEK, ...fields };
}

describe("playerBills", () => {
	test("sorts the player's bills into pending, the opposition's open ones and decided", () => {
		let { view } = viewWithChamber();
		let actor = view.player;
		let tax = { type: "set-tax-rate", actor, tax: "business", rate: 0.05 } as const;
		view.bills = {
			"bill-1": bill({ id: "bill-1", status: "pending", command: tax }),
			"bill-2": bill({
				id: "bill-2",
				status: "announced",
				sponsor: "moderate-opposition",
				command: tax,
			}),
			"bill-3": bill({ id: "bill-3", status: "failed", command: tax, decidedAt: WEEK }),
			"bill-4": bill({ id: "bill-4", status: "pending", chamber: "c-other", command: tax }),
		};
		let sorted = playerBills(view);

		expect(sorted.pending.map((entry) => entry.id)).toEqual(["bill-1"]);
		expect(sorted.opposition.map((entry) => entry.id)).toEqual(["bill-2"]);
		expect(sorted.decided.map((entry) => entry.id)).toEqual(["bill-3"]);
	});

	test("finds the pending law on a mechanism, so the Laws window shows it beside the one in force", () => {
		let { view } = viewWithChamber();
		view.bills = {
			"bill-1": bill({
				id: "bill-1",
				status: "pending",
				kind: "law",
				command: { type: "repeal-policy", actor: view.player, key: "school-transport" },
			}),
		};

		expect(pendingFor(view, "school-transport")?.id).toBe("bill-1");
		expect(pendingFor(view, "street-utilities")).toBeUndefined();
	});
});

describe("wording", () => {
	test("names a tax bill by its rates today and proposed, half points included", () => {
		let { view } = viewWithChamber();
		let command = {
			type: "set-tax-rate",
			actor: view.player,
			tax: "business",
			rate: 0.05,
		} as const;

		expect(billTitle(SPANISH, view, command)).toBe("Ingresos brutos 4,5% → 5%");
	});

	test("says when a failed bill can go again, and how each bloc voted and why", () => {
		let { view } = viewWithChamber();
		let failed = bill({
			id: "bill-1",
			status: "failed",
			command: { type: "set-tax-rate", actor: view.player, tax: "business", rate: 0.05 },
			tally: { yes: 24, required: 31 },
			nextVoteAt: 2 * WEEK,
			votes: [
				{ bloc: "governing", seats: 24, yes: true, reason: "executive" },
				{
					bloc: "hard-opposition",
					seats: 16,
					yes: false,
					reason: "approval-short",
					approval: 0.42,
					threshold: 0.65,
				},
			],
		});

		expect(billStatus(SPANISH, view, failed)).toBe(
			`Rechazado (24 votos, hacían falta 31); podés volver a enviarlo para la sesión del ${SPANISH.day(2 * WEEK)}`,
		);
		expect(voteRows(SPANISH, failed.votes ?? [])).toEqual([
			["Oficialismo", "Sí, 24 bancas: es tu bloque"],
			[
				"Oposición dura",
				`No, 16 bancas: tu aprobación (${SPANISH.percent(0.42)}) no llega a su umbral (${SPANISH.percent(0.65)})`,
			],
		]);
	});

	test("prices a veto only while a passed opposition bill has not taken effect", () => {
		let { view, chamber } = viewWithChamber();
		let command = {
			type: "set-tax-rate",
			actor: view.player,
			tax: "business",
			rate: 0.05,
		} as const;
		let passed = bill({
			id: "bill-1",
			status: "passed",
			sponsor: "moderate-opposition",
			command,
			enactsAt: 2 * WEEK,
		});

		expect(vetoTerms(SPANISH, chamber, passed)).toBe(
			"Cuesta 3 puntos de aprobación; la Legislatura insiste con 40 bancas",
		);
		expect(vetoTerms(SPANISH, chamber, { ...passed, enactedAt: 2 * WEEK })).toBeNull();
		expect(vetoTerms(SPANISH, chamber, { ...passed, sponsor: undefined })).toBeNull();
	});

	test("projects the next election for the governing bloc", () => {
		let { chamber } = viewWithChamber();

		expect(electionLines(SPANISH, chamber, 0)).toEqual([
			`En 3 meses (${SPANISH.month(3 * MONTH)}): con ${SPANISH.percent(0.46)} de aprobación, el Oficialismo pasaría de 24 a 22 bancas`,
		]);
	});

	test("lists approval with its least satisfied outcome first", () => {
		let rows = approvalRows(SPANISH, {
			approval: 0.46,
			components: {
				water: { outcome: 1, expectation: 1, satisfaction: 0.7 },
				electricity: { outcome: 0.5, expectation: 1, satisfaction: 0.2 },
			},
		});

		expect(rows.map(([label]) => label)).toEqual(["Electricidad", "Agua"]);
	});
});

describe("oppositionReason", () => {
	test("keeps each signed amount on one line", () => {
		let { view } = viewWithChamber();
		let reason = oppositionReason(
			SPANISH,
			bill({
				id: "bill-1",
				status: "announced",
				sponsor: "moderate-opposition",
				command: { type: "set-tax-rate", actor: view.player, tax: "business", rate: 0.05 },
				effect: { revenue: -3_900_000, disposableIncome: 41_000 },
			}),
		);

		expect(reason).toMatch(
			/−\u2060\$\u00a039\.000 por mes para el tesoro, \+\u2060\$\u00a0410 por mes/,
		);
	});
});

describe("billNotices", () => {
	test("tells of an announced opposition bill and of a decided one, once each", () => {
		let { view } = viewWithChamber();
		let command = {
			type: "set-tax-rate",
			actor: view.player,
			tax: "business",
			rate: 0.05,
		} as const;
		let announced = bill({
			id: "bill-1",
			status: "announced",
			sponsor: "moderate-opposition",
			command,
		});
		let passed = bill({
			id: "bill-2",
			status: "passed",
			command,
			tally: { yes: 44, required: 31 },
		});

		let notices = billNotices(SPANISH, view, { "bill-2": "pending" }, [announced, passed]);

		expect(notices).toHaveLength(2);
		expect(notices[0]).toMatch(/^Oposición moderada propone Ingresos brutos/);
		expect(notices[1]).toMatch(/: Aprobado el /);
		expect(billNotices(SPANISH, view, { "bill-1": "announced" }, [announced])).toEqual([]);
	});
});

describe("readBillCommand", () => {
	test("reads a veto and a counter bill at the typed percent, and leaves policy forms alone", () => {
		let { view } = viewWithChamber();
		let command = {
			type: "set-tax-rate",
			actor: view.player,
			tax: "business",
			rate: 0.05,
		} as const;
		view.bills = {
			"bill-1": bill({ id: "bill-1", status: "announced", sponsor: "hard-opposition", command }),
		};
		let form = new FormData();
		form.set("bill", "bill-1");
		form.set("rate", "4.75");

		expect(readBillCommand(form, "veto", view)).toEqual({
			type: "veto-bill",
			actor: view.player,
			bill: "bill-1",
		});
		expect(readBillCommand(form, "counter", view)).toEqual({
			type: "set-tax-rate",
			actor: view.player,
			tax: "business",
			rate: 0.0475,
		});
		expect(readBillCommand(new FormData(), "enact", view)).toBeNull();
	});
});

describe("pendingLines", () => {
	test("gives the mechanism a pending law changes its vote date", () => {
		let { view } = viewWithChamber();
		view.bills = {
			"bill-1": bill({
				id: "bill-1",
				status: "pending",
				kind: "law",
				command: { type: "repeal-policy", actor: view.player, key: "school-transport" },
			}),
		};

		expect(Object.keys(pendingLines(SPANISH, view))).toEqual(["school-transport"]);
		expect(pendingLines(SPANISH, view)["school-transport"]).toContain(SPANISH.day(WEEK));
	});
});
