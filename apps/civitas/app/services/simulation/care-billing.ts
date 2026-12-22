/**
 * A month of paying for care: the episodes clinics treated are charged at set prices, settled
 * between private plans, the public plan and households under the policies in force, and what
 * households cannot pay now is advanced to clinics and collected later in instalments.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import type { CareNeed, CareService } from "./care";
import type { Coordination, ReceivableVintage } from "./claims";
import type { AgeBand } from "./demography";
import type { CareClaims } from "./types";
import type { World } from "./world";

import { MONTH } from "./calendar";
import { CARE_SERVICE_ORDER, careNeedByBand, monthlyEpisodes } from "./care";
import { collectInstalments, settleGroup, splitBalance } from "./claims";
import { AGE_BANDS, splitByProfile, stochasticRound } from "./demography";
import { roundCentavos, toCentavos } from "./money";
import { policyFor } from "./policies";

/**
 * What a clinic charges for one episode of each service, in currency units. Illustrative and
 * shaped like regulated fees, to be calibrated by experiments.
 */
export const CARE_CHARGES: Readonly<Record<CareService, number>> = {
	consultation: 40,
	diagnostic: 90,
	medicine: 25,
	procedure: 250,
	"bed-day": 450,
	surgery: 5000,
	"intensive-care": 2200,
	emergency: 300,
	prenatal: 40,
	maternity: 2500,
	rehabilitation: 60,
};

/** Share of residents with a private health plan. */
export const PRIVATELY_INSURED_SHARE = 0.35;

/** Share of a charge a private plan covers. */
export const PRIVATE_PLAN_COVER = 0.8;

/** Share of last month's disposable income households put toward care bills at once. */
export const CARE_BUDGET_SHARE = 0.05;

/** A month with nothing charged. */
export function noClaims(): CareClaims {
	return {
		charged: 0,
		privatePays: 0,
		publicPays: 0,
		paidNow: 0,
		advanced: 0,
		unpaid: 0,
		repaid: 0,
		writtenOff: 0,
		owed: 0,
	};
}

/**
 * Episodes of care billed this month: each service's monthly episodes for the city's cohorts,
 * scaled by the share of that service's need treated at a charging building.
 */
export function treatedEpisodes(
	cohorts: ReadonlyArray<number>,
	treatedShare: (service: CareService) => number,
	random: Random,
	bands: ReadonlyArray<AgeBand> = AGE_BANDS,
): Record<CareService, number> {
	let episodes: CareNeed = monthlyEpisodes(careNeedByBand(cohorts, bands), random);
	let treated = {} as Record<CareService, number>;
	for (let service of CARE_SERVICE_ORDER) {
		let total = episodes[service].reduce((sum, count) => sum + count, 0);
		treated[service] = stochasticRound(total * treatedShare(service), random);
	}
	return treated;
}

/**
 * Bills `episodes` and collects advance instalments, moving every payment with `world.transfer`
 * to clinic providers by their share of `weights` (provider account to weight). Returns the
 * month's claims and the advances still owed afterwards.
 */
export function billCare(
	world: World,
	episodes: Record<CareService, number>,
	weights: ReadonlyMap<string, number>,
	advances: ReadonlyArray<ReceivableVintage>,
): { claims: CareClaims; advances: ReceivableVintage[] } {
	let { households } = world.data.city;
	let territory = world.municipality;
	let coverage = policyFor(world.data, territory, "health-coverage");
	let coordination = policyFor(world.data, territory, "health-coordination");
	let advancing = policyFor(world.data, territory, "health-advances");
	let benefitShare =
		coverage?.policy === "health-coverage/universal-public-insurance"
			? (coverage.parameters.benefitShare ?? 0)
			: null;
	let rule = (coordination?.policy.split("/")[1] ?? "private-primary") as Coordination;

	let claims = noClaims();
	for (let service of CARE_SERVICE_ORDER) {
		let count = episodes[service];
		if (count === 0) continue;
		let charge = toCentavos(CARE_CHARGES[service]);
		let settled = settleGroup(
			{
				episodes: count,
				privatelyInsured: Math.round(count * PRIVATELY_INSURED_SHARE),
				charge,
				privateLimit: roundCentavos(charge * PRIVATE_PLAN_COVER),
				publicLimit: benefitShare === null ? null : roundCentavos(charge * benefitShare),
			},
			rule,
		);
		claims.charged += settled.charged;
		claims.privatePays += settled.privatePays;
		claims.publicPays += settled.publicPays;
		claims.unpaid += settled.balance;
	}

	let income = disposableIncome(world);
	let split = splitBalance(claims.unpaid, Math.floor(income * CARE_BUDGET_SHARE));
	claims.paidNow = split.paidNow;
	claims.unpaid -= split.paidNow;
	let lender = advancing === null ? undefined : world.data.governments[advancing.government];
	if (lender !== undefined) {
		claims.advanced = claims.unpaid;
		claims.unpaid = 0;
	}

	let insurer =
		benefitShare === null || coverage === null
			? undefined
			: world.data.governments[coverage.government];
	pay(world, households, weights, claims.privatePays + claims.paidNow, "care-fees");
	if (insurer !== undefined)
		pay(world, insurer.account, weights, claims.publicPays, "public-insurance");
	if (lender === undefined || advancing === null) {
		return { claims, advances: [...advances] };
	}
	pay(world, lender.account, weights, claims.advanced, "care-advance");
	let owed = [...advances];
	if (claims.advanced > 0) owed.push({ issued: monthIndex(world), outstanding: claims.advanced });
	let collection = collectInstalments(
		owed,
		income,
		{
			affordableShare: advancing.parameters.affordableShare ?? 0,
			monthlyInterest: advancing.parameters.monthlyInterest ?? 0,
			writeOffMonths: Math.round((advancing.parameters.writeOffYears ?? 0) * 12),
		},
		monthIndex(world),
	);
	claims.repaid = world.transfer(
		households,
		lender.account,
		collection.repaid,
		"advance-repayment",
	);
	claims.writtenOff = collection.writtenOff;
	let shortfall = collection.repaid - claims.repaid;
	let remaining = collection.vintages;
	if (shortfall > 0) remaining.push({ issued: monthIndex(world), outstanding: shortfall });
	claims.owed = remaining.reduce((sum, vintage) => sum + vintage.outstanding, 0);
	return { claims, advances: remaining };
}

/** Pays `amount` from `from` to clinic providers by their weights, skipping a provider's own account. */
function pay(
	world: World,
	from: string,
	weights: ReadonlyMap<string, number>,
	amount: number,
	reason: string,
) {
	if (amount <= 0) return;
	let accounts = [...weights.keys()];
	let parts = splitByProfile(
		amount,
		accounts.map((account) => weights.get(account) ?? 0),
	);
	for (let [index, account] of accounts.entries()) {
		let part = parts[index] ?? 0;
		if (part > 0 && account !== from) world.transfer(from, account, part, reason);
	}
}

/** Households' net receipts last month, before spending: wages less rent, taxes and bills. */
function disposableIncome(world: World): number {
	let flows = world.data.ledger.previous[world.data.city.households] ?? {};
	let net = 0;
	for (let [reason, amount] of Object.entries(flows)) {
		if (reason !== "consumption") net += amount;
	}
	return Math.max(0, net);
}

/** Months since the founding, the age advances are measured in. */
function monthIndex(world: World): number {
	return Math.floor(world.data.time / MONTH);
}
