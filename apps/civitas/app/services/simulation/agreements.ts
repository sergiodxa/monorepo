/**
 * Agreements between governments: one party proposes a monthly transfer, the other accepts or
 * rejects it, and the public-finance system pays each accepted month. A simulated party answers
 * at once by a stated rule, so the player always learns why an offer was taken or refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WorldState } from "./types";
import type { World } from "./world";

import { controlledGovernments } from "./control";
import { lastMonthBudget } from "./governance";

/** A monthly payment from one government to another, for a fixed number of months. */
export interface TransferTerms {
	payer: string;
	payee: string;
	/** Centavos paid each month. */
	amount: number;
	months: number;
}

/**
 * Why a party accepted or rejected a proposal. A simulated payee takes any funds; a simulated
 * payer pays only out of last month's surplus; a party the player controls answers for itself.
 */
export type ResponseReason = "receives-funds" | "surplus-covers" | "no-surplus" | "player";

/** A party's answer to a proposal, with the measurement its rule compared, in centavos. */
export interface AgreementResponse {
	by: string;
	accepted: boolean;
	reason: ResponseReason;
	measured?: number;
	threshold?: number;
}

/** An agreement from its proposal to its end; `monthsPaid` and `shortfall` count settlements. */
export interface Agreement {
	id: string;
	kind: "transfer";
	proposer: string;
	counterparty: string;
	terms: TransferTerms;
	proposedAt: number;
	status: "proposed" | "active" | "rejected" | "ended";
	response?: AgreementResponse;
	monthsPaid: number;
	/** Centavos the payer owed and could not pay; a short month still counts as settled. */
	shortfall: number;
	endedAt?: number;
	endReason?: "completed" | "terminated";
}

/**
 * How a simulated counterparty answers a transfer: as payee it accepts, and as payer it accepts
 * only when last month's budget left a surplus at least the monthly amount.
 */
export function simulatedResponse(world: World, agreement: Agreement): AgreementResponse {
	let by = agreement.counterparty;
	if (agreement.terms.payee === by) return { by, accepted: true, reason: "receives-funds" };
	let account = world.data.governments[by]?.account ?? "";
	let { net } = lastMonthBudget(world, account);
	let accepted = net >= agreement.terms.amount;
	return {
		by,
		accepted,
		reason: accepted ? "surplus-covers" : "no-surplus",
		measured: net,
		threshold: agreement.terms.amount,
	};
}

/**
 * Records a proposal. A counterparty the player does not control answers it at once by its rule;
 * one the player controls leaves it proposed until a `respond-agreement` command answers it.
 */
export function proposeAgreement(
	world: World,
	proposer: string,
	counterparty: string,
	terms: TransferTerms,
): Agreement {
	let agreement: Agreement = {
		id: world.nextId("ag"),
		kind: "transfer",
		proposer,
		counterparty,
		terms,
		proposedAt: world.data.time,
		status: "proposed",
		monthsPaid: 0,
		shortfall: 0,
	};
	world.data.agreements[agreement.id] = agreement;
	if (!controlledGovernments(world.data).includes(counterparty)) {
		answer(agreement, simulatedResponse(world, agreement));
	}
	world.changes.push({ type: "agreement", agreement: structuredClone(agreement) });
	return agreement;
}

/** Applies an answer: an accepted proposal starts paying at the next month's settlement. */
export function answer(agreement: Agreement, response: AgreementResponse): void {
	agreement.response = response;
	agreement.status = response.accepted ? "active" : "rejected";
}

/** Ends an active agreement on a party's word; months already paid stay paid. */
export function terminateAgreement(world: World, agreement: Agreement): void {
	agreement.status = "ended";
	agreement.endedAt = world.data.time;
	agreement.endReason = "terminated";
	world.changes.push({ type: "agreement", agreement: structuredClone(agreement) });
}

/**
 * Pays one month of every active agreement in id order. A payer short of money pays what it
 * has and the rest is recorded as shortfall; the agreement completes after its last month.
 */
export function settleAgreements(world: World): void {
	let ids = Object.keys(world.data.agreements).sort();
	for (let id of ids) {
		let agreement = world.data.agreements[id];
		if (agreement === undefined || agreement.status !== "active") continue;
		let { payer, payee, amount, months } = agreement.terms;
		let from = world.data.governments[payer]?.account ?? "";
		let to = world.data.governments[payee]?.account ?? "";
		let paid = world.transfer(from, to, amount, "transfer");
		agreement.shortfall += amount - paid;
		agreement.monthsPaid += 1;
		if (agreement.monthsPaid >= months) {
			agreement.status = "ended";
			agreement.endedAt = world.data.time;
			agreement.endReason = "completed";
		}
		world.changes.push({ type: "agreement", agreement: structuredClone(agreement) });
	}
}

/** The agreements a government is a party to, newest first. */
export function agreementsOf(
	state: Pick<WorldState, "agreements">,
	government: string,
): Agreement[] {
	return Object.values(state.agreements)
		.filter(
			(agreement) => agreement.proposer === government || agreement.counterparty === government,
		)
		.sort((a, b) => b.proposedAt - a.proposedAt || b.id.localeCompare(a.id));
}
