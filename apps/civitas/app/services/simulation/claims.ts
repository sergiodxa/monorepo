/**
 * Who pays for care: settling a claim between a private plan, the public plan and the
 * household under a coordination rule, and the recoverable advances the state pays providers
 * for balances households cannot meet at once. Every amount is whole centavos.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { roundCentavos } from "./money";

/**
 * Which plan pays first: the private plan (`private-primary`), the public plan
 * (`public-primary`), or one plan alone with the other left out.
 */
export type Coordination = "private-primary" | "public-primary" | "public-only" | "private-only";

/** Every coordination rule, so experiments and tests can run each one. */
export const COORDINATION_RULES: ReadonlyArray<Coordination> = [
	"private-primary",
	"public-primary",
	"public-only",
	"private-only",
];

/**
 * One episode's allowed charge and what each plan covers for it, in centavos. A `null` limit
 * means the patient has no such plan.
 */
export interface Claim {
	charge: number;
	privateLimit: number | null;
	publicLimit: number | null;
}

/** How a charge is split; the three parts always add up to the charge exactly. */
export interface Settlement {
	privatePays: number;
	publicPays: number;
	balance: number;
}

/** Episodes of one service at one provider, the privately insured among them, and their terms. */
export interface ClaimGroup {
	episodes: number;
	privatelyInsured: number;
	charge: number;
	privateLimit: number;
	publicLimit: number | null;
}

/** A group's settlement summed over its episodes. */
export interface GroupSettlement extends Settlement {
	charged: number;
}

/** Advances issued in one month and still owed, so each can be written off at its own age. */
export interface ReceivableVintage {
	/** The month index the advance was paid in. */
	issued: number;
	outstanding: number;
}

/** How households repay advances. */
export interface AdvanceTerms {
	/** The most of a month's disposable income instalments may take. */
	affordableShare: number;
	/** Interest added to what is owed each month; zero for interest-free advances. */
	monthlyInterest: number;
	/** Months after which whatever is still owed on an advance is written off. */
	writeOffMonths: number;
}

/** One month of collection: what was repaid, accrued and written off, and what is still owed. */
export interface Collection {
	repaid: number;
	interest: number;
	writtenOff: number;
	vintages: ReceivableVintage[];
}

/**
 * Splits a claim between the plans and the household. The first plan pays up to its limit,
 * the second pays up to its limit from what remains, and the household owes the rest, so no
 * claim is reimbursed above its charge.
 */
export function settleClaim(claim: Claim, rule: Coordination): Settlement {
	let charge = Math.max(0, claim.charge);
	let privateLimit = rule === "public-only" ? null : claim.privateLimit;
	let publicLimit = rule === "private-only" ? null : claim.publicLimit;
	if (rule === "public-primary") {
		let publicPays = pay(charge, publicLimit);
		let privatePays = pay(charge - publicPays, privateLimit);
		return { privatePays, publicPays, balance: charge - publicPays - privatePays };
	}
	let privatePays = pay(charge, privateLimit);
	let publicPays = pay(charge - privatePays, publicLimit);
	return { privatePays, publicPays, balance: charge - privatePays - publicPays };
}

/**
 * Settles every episode of a group: the privately insured (at most every episode) under both
 * plans, the rest under the public plan alone, so a month's claims are aggregated per
 * provider, service and payer rather than per patient.
 */
export function settleGroup(group: ClaimGroup, rule: Coordination): GroupSettlement {
	let episodes = Math.max(0, group.episodes);
	let insured = Math.min(episodes, Math.max(0, group.privatelyInsured));
	let withPlan = settleClaim(
		{ charge: group.charge, privateLimit: group.privateLimit, publicLimit: group.publicLimit },
		rule,
	);
	let without = settleClaim(
		{ charge: group.charge, privateLimit: null, publicLimit: group.publicLimit },
		rule,
	);
	let others = episodes - insured;
	return {
		charged: episodes * Math.max(0, group.charge),
		privatePays: insured * withPlan.privatePays + others * without.privatePays,
		publicPays: insured * withPlan.publicPays + others * without.publicPays,
		balance: insured * withPlan.balance + others * without.balance,
	};
}

/**
 * Splits a household balance into what is paid now, up to what the household can afford this
 * month, and what the state advances to the provider, which receives the whole balance at once.
 */
export function splitBalance(
	balance: number,
	affordable: number,
): { paidNow: number; advanced: number } {
	let paidNow = Math.min(Math.max(0, balance), Math.max(0, affordable));
	return { paidNow, advanced: Math.max(0, balance) - paidNow };
}

/**
 * One month of repayments: interest accrues on what is owed, instalments up to the affordable
 * share of `disposableIncome` repay the oldest vintages first, and vintages at least
 * `writeOffMonths` old are written off. Repaid plus written off plus still owed always equals
 * what was owed plus interest.
 */
export function collectInstalments(
	vintages: ReadonlyArray<ReceivableVintage>,
	disposableIncome: number,
	terms: AdvanceTerms,
	month: number,
): Collection {
	let interest = 0;
	let owed = [...vintages]
		.sort((a, b) => a.issued - b.issued)
		.map((vintage) => {
			let accrued = Math.max(0, roundCentavos(vintage.outstanding * terms.monthlyInterest));
			interest += accrued;
			return { issued: vintage.issued, outstanding: vintage.outstanding + accrued };
		});
	let capacity = Math.max(0, Math.floor(disposableIncome * terms.affordableShare));
	let repaid = 0;
	for (let vintage of owed) {
		let instalment = Math.min(capacity - repaid, vintage.outstanding);
		vintage.outstanding -= instalment;
		repaid += instalment;
	}
	let writtenOff = 0;
	let remaining: ReceivableVintage[] = [];
	for (let vintage of owed) {
		if (vintage.outstanding === 0) continue;
		if (month - vintage.issued >= terms.writeOffMonths) writtenOff += vintage.outstanding;
		else remaining.push(vintage);
	}
	return { repaid, interest, writtenOff, vintages: remaining };
}

/** What a plan with `limit` pays toward `remaining`; nothing without a plan. */
function pay(remaining: number, limit: number | null): number {
	if (limit === null) return 0;
	return Math.min(remaining, Math.max(0, limit));
}
