/**
 * The developer's choice among appraised sites: the parcel and type with the largest surplus
 * of its bid over the owner's ask that it can afford, a cause for every site passed over, and
 * the window of offered parcels it appraises each day so the work stays bounded on any map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** One building type appraised on one offered parcel, in currency units. */
export interface Candidate {
	parcel: string;
	type: string;
	/** The residual land value the developer can pay and keep its margin. */
	bid: number;
	/** Construction, earthworks and financing. */
	cost: number;
	/** What the land owner asks: the reserve in a tender, or the posted price. */
	ask: number;
}

/** Why a developer passed over a site, as a code the page explains. */
export type RejectionCause = "bid-below-reserve" | "insufficient-funds" | "worth-less-than-cost";

/** A site passed over, and why. */
export interface Rejection {
	parcel: string;
	type: string;
	cause: RejectionCause;
}

/** The site chosen, if any, and every site passed over. */
export interface SiteChoice {
	chosen: Candidate | null;
	rejections: Rejection[];
}

/** Orders ids by code unit, the same on every runtime and locale. */
function compareIds(a: string, b: string): number {
	if (a === b) return 0;
	return a < b ? -1 : 1;
}

/** Candidates by parcel id, then type id, so choices and rejections come out in one order. */
function byIds(a: Candidate, b: Candidate): number {
	return compareIds(a.parcel, b.parcel) || compareIds(a.type, b.type);
}

/** Why `candidate` cannot be taken with `funds`, or null when it can. */
function causeAgainst(candidate: Candidate, funds: number): RejectionCause | null {
	if (candidate.bid < 0) return "worth-less-than-cost";
	if (candidate.bid < candidate.ask) return "bid-below-reserve";
	if (candidate.cost + candidate.ask > funds) return "insufficient-funds";
	return null;
}

/**
 * Picks the affordable candidate whose bid exceeds its ask by the most, ties by parcel then
 * type id, so the same appraisals always choose the same site. Funds must cover the land and
 * the whole building, since developers build from equity until a lender exists.
 */
export function chooseSite(candidates: ReadonlyArray<Candidate>, funds: number): SiteChoice {
	let chosen: Candidate | null = null;
	let rejections: Rejection[] = [];
	for (let candidate of [...candidates].sort(byIds)) {
		let cause = causeAgainst(candidate, funds);
		if (cause !== null) {
			rejections.push({ parcel: candidate.parcel, type: candidate.type, cause });
			continue;
		}
		if (chosen === null || candidate.bid - candidate.ask > chosen.bid - chosen.ask)
			chosen = candidate;
	}
	return { chosen, rejections };
}

/**
 * The next `count` offered parcels after `cursor`, in id order and wrapping around, with the
 * cursor to resume from tomorrow; a day appraises a bounded number of parcels however many are
 * on offer, and every one is reached in turn. A cursor no longer offered resumes where it sorts.
 */
export function appraisalWindow(
	offered: ReadonlyArray<string>,
	cursor: string | null,
	count: number,
): { parcels: string[]; cursor: string | null } {
	let sorted = [...offered].sort(compareIds);
	if (sorted.length === 0) return { parcels: [], cursor };
	let start = cursor === null ? 0 : sorted.findIndex((id) => compareIds(id, cursor) > 0);
	if (start < 0) start = 0;
	let parcels: string[] = [];
	for (let step = 0; step < Math.min(count, sorted.length); step++) {
		let id = sorted[(start + step) % sorted.length];
		if (id !== undefined) parcels.push(id);
	}
	return { parcels, cursor: parcels.at(-1) ?? cursor };
}
