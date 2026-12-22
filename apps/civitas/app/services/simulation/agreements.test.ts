/**
 * Agreements between governments: a simulated payee accepts a transfer and a simulated payer
 * pays only out of a surplus, an accepted transfer pays monthly until it completes or a party
 * ends it, a sandbox player answers for both sides, and bad proposals are refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Simulation } from "./engine";

import { activeAgreement, agreementsOf, INTERCONNECTION_DEMAND } from "./agreements";
import { MONTH } from "./calendar";
import { toCentavos } from "./money";
import { powerTerms } from "./power-offers";
import { PRESETS } from "./settings";

const CITY = "g-ar-caba";
const PROVINCE = "g-ar-ba";

/** Proposes a transfer as the city and returns the agreement it recorded. */
function propose(sim: Simulation, payer: string, payee: string, amount: number, months: number) {
	unwrap(
		sim.execute({
			type: "propose-agreement",
			actor: CITY,
			kind: "transfer",
			payer,
			payee,
			amount,
			months,
		}),
	);
	let agreement = agreementsOf(sim.world.data, CITY)[0];
	if (agreement === undefined) throw new TypeError("no agreement recorded");
	return agreement;
}

describe("simulated answers", () => {
	test("the province accepts money from the city and is paid each month until the term ends", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let agreement = propose(sim, CITY, PROVINCE, 1_000, 2);
		expect(agreement.status).toBe("active");
		expect(agreement.response).toEqual({ by: PROVINCE, accepted: true, reason: "receives-funds" });

		sim.advanceTo(MONTH);
		expect(sim.world.data.ledger.previous["a-g-ar-ba"]?.transfer).toBe(toCentavos(1_000));
		sim.advanceTo(3 * MONTH);
		let settled = sim.world.data.agreements[agreement.id];
		expect(settled).toMatchObject({ status: "ended", endReason: "completed", monthsPaid: 2 });
		expect(settled?.shortfall).toBe(0);
	});

	test("a province in deficit refuses to pay the city, and says by how much it falls short", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		sim.advanceTo(MONTH);
		let agreement = propose(sim, PROVINCE, CITY, 1_000_000, 12);

		expect(agreement.status).toBe("rejected");
		expect(agreement.response).toMatchObject({
			by: PROVINCE,
			accepted: false,
			reason: "no-surplus",
			threshold: toCentavos(1_000_000),
		});
		expect(agreement.response?.measured).toBeLessThan(toCentavos(1_000_000));
	});

	test("a payer short of money pays what it has and records the rest as shortfall", () => {
		let sim = createSmallWorld({ startingFunds: 0 }, { trackChanges: false });
		let account = "a-g-ar-caba";
		sim.world.transfer(account, sim.world.data.city.external, sim.world.balance(account), "test");
		let agreement = propose(sim, CITY, PROVINCE, 1_000, 1);

		sim.advanceTo(MONTH);
		expect(sim.world.data.agreements[agreement.id]?.shortfall).toBeGreaterThan(0);
	});
});

describe("agreements in force", () => {
	test("a system finds the oldest agreement of a kind in force for either party, until it ends", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		expect(activeAgreement(sim.world, CITY, "transfer")).toBeUndefined();
		let first = propose(sim, CITY, PROVINCE, 1_000, 1);
		propose(sim, CITY, PROVINCE, 2_000, 6);

		expect(activeAgreement(sim.world, CITY, "transfer")?.id).toBe(first.id);
		expect(activeAgreement(sim.world, PROVINCE, "transfer")?.id).toBe(first.id);
		sim.advanceTo(2 * MONTH);
		expect(activeAgreement(sim.world, CITY, "transfer")?.terms.amount).toBe(toCentavos(2_000));
	});
});

describe("the player's own answers", () => {
	test("in a sandbox the counterparty waits for the player's answer, and either party may end it", () => {
		let sim = createSmallWorld({ settings: PRESETS.sandbox }, { trackChanges: false });
		let agreement = propose(sim, CITY, PROVINCE, 500, 12);
		expect(agreement.status).toBe("proposed");

		let wrongParty = sim.execute({
			type: "respond-agreement",
			actor: CITY,
			agreement: agreement.id,
			accept: true,
		});
		expect(isFailure(wrongParty) && wrongParty.error.code).toBe("not-a-party");

		unwrap(
			sim.execute({
				type: "respond-agreement",
				actor: PROVINCE,
				agreement: agreement.id,
				accept: true,
			}),
		);
		expect(sim.world.data.agreements[agreement.id]?.response?.reason).toBe("player");

		unwrap(sim.execute({ type: "terminate-agreement", actor: PROVINCE, agreement: agreement.id }));
		expect(sim.world.data.agreements[agreement.id]).toMatchObject({
			status: "ended",
			endReason: "terminated",
		});
		sim.advanceTo(MONTH);
		expect(sim.world.data.ledger.previous["a-g-ar-ba"]?.transfer).toBeUndefined();
	});
});

describe("interconnection", () => {
	/** Asks the province for grid contract L's technology for `months`. */
	function ask(sim: Simulation, months: number) {
		return sim.execute({
			type: "propose-agreement",
			actor: CITY,
			kind: "interconnection",
			grantor: PROVINCE,
			technology: "regional-interconnection",
			months,
		});
	}

	test("the province connects a city that already draws contract M's output, and it may build contract L", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		expect(powerTerms(sim.world, "gridContractLarge")?.gate).toEqual({
			kind: "technology",
			technology: "regional-interconnection",
			grantor: PROVINCE,
			threshold: INTERCONNECTION_DEMAND,
		});

		unwrap(ask(sim, 2));
		expect(agreementsOf(sim.world.data, CITY)[0]?.response).toMatchObject({
			accepted: false,
			reason: "demand-short",
			threshold: INTERCONNECTION_DEMAND,
		});

		sim.world.data.stats.electricity.demand = INTERCONNECTION_DEMAND;
		unwrap(ask(sim, 2));
		expect(activeAgreement(sim.world, CITY, "interconnection")?.response?.reason).toBe(
			"demand-covers",
		);
		expect(powerTerms(sim.world, "gridContractLarge")?.gate).toBeUndefined();

		sim.advanceTo(3 * MONTH);
		expect(activeAgreement(sim.world, CITY, "interconnection")).toBeUndefined();
		expect(powerTerms(sim.world, "gridContractLarge")?.gate).toMatchObject({ kind: "technology" });
	});

	test("only the region's grid technologies can be asked for", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let refused = sim.execute({
			type: "propose-agreement",
			actor: CITY,
			kind: "interconnection",
			grantor: PROVINCE,
			technology: "diesel-generation",
			months: 12,
		});
		expect(isFailure(refused) && refused.error.code).toBe("invalid-agreement");
	});
});

describe("refusals", () => {
	test("a proposal must involve the actor, another government, a positive amount and a term", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let base = { type: "propose-agreement" as const, actor: CITY, kind: "transfer" as const };
		for (let terms of [
			{ payer: PROVINCE, payee: "g-ar", amount: 100, months: 1 },
			{ payer: CITY, payee: CITY, amount: 100, months: 1 },
			{ payer: CITY, payee: "g-nowhere", amount: 100, months: 1 },
			{ payer: CITY, payee: PROVINCE, amount: 0, months: 1 },
			{ payer: CITY, payee: PROVINCE, amount: 100, months: 0 },
			{ payer: CITY, payee: PROVINCE, amount: 100, months: 361 },
		]) {
			let result = sim.execute({ ...base, ...terms });
			expect(isFailure(result) && result.error.code).toBe("invalid-agreement");
		}
		let unknown = sim.execute({ type: "terminate-agreement", actor: CITY, agreement: "ag-none" });
		expect(isFailure(unknown) && unknown.error.code).toBe("unknown-agreement");
	});
});
