/**
 * The lease rules a game's tenure settings choose: how long a lease runs for each use, whether
 * it renews at expiry and why not, and what a renewal, a resale and ground rent cost. Pure
 * rules over plain numbers, in currency units; the caller rounds to centavos where it charges.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { GameSettings } from "./settings";

import { MONTH, YEAR } from "./calendar";

/** What a lease permits its holder to build. */
export type LeaseUse = "residential" | "commercial" | "industrial" | "mixed";

/** The tenure settings a game chooses at setup, saved with it. */
export interface LeasePolicy {
	/** Term in years, per use. */
	years: Readonly<Record<LeaseUse, number>>;
	/** `automatic`: renew unless the government has plans for the land; `revert`: never renew. */
	renewal: "automatic" | "revert";
	/** `premium`: a renewal pays the appraised premium for the added years; `free`: it pays nothing. */
	renewalPrice: "premium" | "free";
	resale: "free" | "duty" | "forbidden";
	/** Share of a resale price paid to the land owner, under the `duty` resale setting. */
	transferDuty: number;
	/** Share of the premium charged as ground rent every month; 0 charges none. */
	groundRentShare: number;
}

/** The scenario defaults the user chose: long terms, renewal unless planned, free resale. */
export const DEFAULT_LEASE_POLICY: LeasePolicy = {
	years: { residential: 99, commercial: 60, industrial: 30, mixed: 99 },
	renewal: "automatic",
	renewalPrice: "premium",
	resale: "free",
	transferDuty: 0,
	groundRentShare: 0,
};

/** What the government knows about a parcel when its lease expires. */
export interface RenewalCheck {
	/** Whether the parcel's zoning still permits the lease's use. */
	usePermitted: boolean;
	reserved: boolean;
	/** Whether a planned public work covers the parcel. */
	plannedWork: boolean;
}

/** Why a lease reverts instead of renewing, as a code the page explains. */
export type RevertCause = "policy-reverts" | "planned-work" | "reserved" | "use-not-permitted";

/** A refused lease action. */
export class LeaseError extends Error {
	readonly code: "resale-forbidden";

	/** @param code The reason, shown to the player through its translation. */
	constructor(code: "resale-forbidden", message: string) {
		super(message);
		this.name = "LeaseError";
		this.code = code;
	}
}

/** A lease's length for `use` under `policy`, in minutes of game time. */
export function leaseTerm(policy: LeasePolicy, use: LeaseUse): number {
	return policy.years[use] * YEAR;
}

/** Whole months left on a lease at minute `now`; none once it has expired. */
export function remainingMonths(lease: { expiresAt: number }, now: number): number {
	return Math.max(0, Math.floor((lease.expiresAt - now) / MONTH));
}

/**
 * Whether an expiring lease renews. Under automatic renewal it does unless the government has
 * plans for the land; the cause reported is the first that applies, a planned work before a
 * reservation before a use the zoning no longer permits, so the page names the strongest plan.
 */
export function renewalDecision(
	policy: LeasePolicy,
	check: RenewalCheck,
): { renew: true } | { renew: false; cause: RevertCause } {
	if (policy.renewal === "revert") return { renew: false, cause: "policy-reverts" };
	if (check.plannedWork) return { renew: false, cause: "planned-work" };
	if (check.reserved) return { renew: false, cause: "reserved" };
	if (!check.usePermitted) return { renew: false, cause: "use-not-permitted" };
	return { renew: true };
}

/** What a renewal costs, given the appraised premium for the added years; never negative. */
export function renewalPremium(policy: LeasePolicy, appraisedPremium: number): number {
	if (policy.renewalPrice === "free") return 0;
	return Math.max(0, appraisedPremium);
}

/** What a resale at `price` owes the land owner, or why it may not happen. */
export function resaleCharge(policy: LeasePolicy, price: number): Result<number, LeaseError> {
	if (policy.resale === "forbidden") {
		return failure(
			new LeaseError("resale-forbidden", "This game's tenure forbids reselling a lease"),
		);
	}
	return success(policy.resale === "duty" ? price * policy.transferDuty : 0);
}

/** The monthly ground rent a lease bought for `premium` carries. */
export function groundRent(policy: LeasePolicy, premium: number): number {
	return premium * policy.groundRentShare;
}

/** The monthly ground rent the `share-of-premium` setting charges: about 5% of the premium a year. */
export const GROUND_RENT_SHARE = 0.004;

/** The lease rules a game's settings choose. */
export function leasePolicyOf(
	settings: Pick<
		GameSettings,
		| "leaseYearsResidential"
		| "leaseYearsCommercial"
		| "leaseYearsIndustrial"
		| "leaseRenewal"
		| "renewalPrice"
		| "leaseResale"
		| "leaseTransferDuty"
		| "groundRent"
	>,
): LeasePolicy {
	return {
		years: {
			residential: settings.leaseYearsResidential,
			commercial: settings.leaseYearsCommercial,
			industrial: settings.leaseYearsIndustrial,
			mixed: settings.leaseYearsResidential,
		},
		renewal: settings.leaseRenewal === "always-revert" ? "revert" : "automatic",
		renewalPrice: settings.renewalPrice,
		resale: settings.leaseResale === "transfer-duty" ? "duty" : settings.leaseResale,
		transferDuty: settings.leaseTransferDuty,
		groundRentShare: settings.groundRent === "share-of-premium" ? GROUND_RENT_SHARE : 0,
	};
}
