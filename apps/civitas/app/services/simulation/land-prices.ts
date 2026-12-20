/**
 * Land and rent prices from market mechanisms: a rent index that moves toward a target
 * vacancy, rents that rise where commuting costs less, assessed values from past premiums, and
 * tenders that clear at the best bid over a reserve. Pure, in currency units.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How the rent index answers vacancy each month. */
export interface RentMarket {
	/** The vacancy at which rents hold steady: homes between tenants and on the market. */
	targetVacancy: number;
	/** Relative change in rent per unit of vacancy below target, each month. */
	elasticity: number;
	/** Largest relative change in one month, either way, so rents adjust over a year, not a day. */
	maxMonthlyChange: number;
}

/**
 * Defaults for a first calibration: 5% vacancy is a working market, half a percent of rent per
 * point of vacancy gap a month, and at most 2% a month (about 27% a year).
 */
export const DEFAULT_RENT_MARKET: RentMarket = {
	targetVacancy: 0.05,
	elasticity: 0.5,
	maxMonthlyChange: 0.02,
};

/** What a commute costs a household, the price of the time and money it spends travelling. */
export interface CommuteCost {
	/** Cost of travelling one kilometre once, in currency units. */
	costPerKm: number;
	/** What a minute spent commuting is worth to a household, in currency units. */
	valuePerMinute: number;
	/** Commuting trips a household makes in a month, both ways counted. */
	tripsPerMonth: number;
}

/** The latest premium paid for comparable land, and the rent index then and now. */
export interface Comparable {
	premiumPerSquareMeter: number;
	indexThen: number;
	indexNow: number;
}

/** One sealed bid in a tender. */
export interface Bid {
	bidder: string;
	amount: number;
}

/** How a tender ended: sold to one bidder at its bid, or unsold with the reason and best bid. */
export type TenderResult =
	| { status: "sold"; bidder: string; price: number }
	| { status: "unsold"; cause: "bid-below-reserve" | "no-bidders"; bestBid: number | null };

/** Next month's rent index from this month's and the market's vacancy. */
export function adjustRentIndex(index: number, vacancy: number, market: RentMarket): number {
	let change = market.elasticity * (market.targetVacancy - vacancy);
	let capped = Math.max(-market.maxMonthlyChange, Math.min(market.maxMonthlyChange, change));
	return index * (1 + capped);
}

/**
 * Each district's expected monthly commuting cost: trips spread over the districts with jobs in
 * proportion to their jobs, each costing its road kilometres and its minutes at the household's
 * value of time. A district cut off from jobs pays an infinite cost, which no rent premium can
 * match; with no jobs anywhere, nobody commutes.
 *
 * @param skims Road km and travel minutes between district centres, `[from][to]`.
 * @param jobs Jobs in each district.
 */
export function commutingCosts(
	skims: {
		km: ReadonlyArray<ReadonlyArray<number>>;
		minutes: ReadonlyArray<ReadonlyArray<number>>;
	},
	jobs: ReadonlyArray<number>,
	cost: CommuteCost,
): number[] {
	let total = jobs.reduce((sum, count) => sum + count, 0);
	return skims.km.map((row, from) => {
		if (total <= 0) return 0;
		let trip = 0;
		for (let [to, count] of jobs.entries()) {
			if (count <= 0) continue;
			let km = row[to] ?? Infinity;
			let minutes = skims.minutes[from]?.[to] ?? Infinity;
			if (!Number.isFinite(km) || !Number.isFinite(minutes)) return Infinity;
			trip += (count / total) * (km * cost.costPerKm + minutes * cost.valuePerMinute);
		}
		return trip * cost.tripsPerMonth;
	});
}

/**
 * The monthly rent premium each district supports: what its households save in commuting over
 * the costliest occupied district they could live in instead. Empty and cut-off districts earn
 * none and set no reference.
 */
export function commutingPremiums(
	costs: ReadonlyArray<number>,
	occupied: ReadonlyArray<boolean>,
): number[] {
	let reference = 0;
	for (let [district, cost] of costs.entries()) {
		if (occupied[district] === true && Number.isFinite(cost)) reference = Math.max(reference, cost);
	}
	return costs.map((cost, district) =>
		occupied[district] === true && Number.isFinite(cost) ? reference - cost : 0,
	);
}

/** A parcel's assessed value: the comparable premium per m², moved with rents since, times its area. */
export function assessedValue(comparable: Comparable, area: number): number {
	return comparable.premiumPerSquareMeter * (comparable.indexNow / comparable.indexThen) * area;
}

/** The least a land owner accepts in a tender: its reserve share of the assessed value. */
export function reservePrice(assessed: number, reserveShare: number): number {
	return Math.max(0, assessed * reserveShare);
}

/** Orders ids by code unit, the same on every runtime and locale. */
function compareIds(a: string, b: string): number {
	if (a === b) return 0;
	return a < b ? -1 : 1;
}

/**
 * Clears a sealed-bid tender: the highest bid at or above the reserve wins and pays what it bid,
 * ties going to the bidder whose id sorts first, so the outcome never depends on bid order.
 */
export function clearTender(bids: ReadonlyArray<Bid>, reserve: number): TenderResult {
	let ranked = [...bids].sort((a, b) => b.amount - a.amount || compareIds(a.bidder, b.bidder));
	let best = ranked[0];
	if (best === undefined) return { status: "unsold", cause: "no-bidders", bestBid: null };
	if (best.amount < reserve)
		return { status: "unsold", cause: "bid-below-reserve", bestBid: best.amount };
	return { status: "sold", bidder: best.bidder, price: best.amount };
}
