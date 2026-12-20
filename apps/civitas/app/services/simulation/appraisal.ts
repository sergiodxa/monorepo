/**
 * A developer's appraisal of a site: the rent a building would earn over a lease, discounted
 * to today, less what it costs to build and finance, is the most it can bid for the land.
 * Pure arithmetic over currency units; the caller rounds once to centavos where it charges.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Months in a year, the compounding period of an annual rate. */
const MONTHS_PER_YEAR = 12;

/**
 * Share of the construction period the whole outlay is borrowed for: spending runs roughly
 * evenly from the first day to the last, so on average it is outstanding for half the period.
 */
const AVERAGE_DRAW_SHARE = 0.5;

/** What a developer knows about one building type on one parcel. Money is in currency units. */
export interface AppraisalInput {
	/** Floor area the building lets, in m². */
	rentableArea: number;
	/** Monthly rent the market pays per m² at this location. */
	rentPerSquareMeter: number;
	/** Share of the area expected to stand empty, between 0 and 1. */
	vacancy: number;
	/** Share of full operation the site's road and utility service allows, between 0 and 1. */
	efficiency: number;
	/** Monthly costs the owner pays while it stands: upkeep, maintenance and utility bills. */
	monthlyCosts: number;
	/** Monthly ground rent to the land owner. */
	groundRent: number;
	/** Months of income the lease leaves: the term from the expected opening. */
	leaseMonths: number;
	/** The developer's monthly discount rate, its opportunity cost of money. */
	monthlyDiscountRate: number;
	constructionCost: number;
	/** Cost of grading the footprint to what the type's site requires. */
	earthworks: number;
	/** Months from the start of construction to opening. */
	constructionMonths: number;
	/** Return the developer keeps on top of every cost, as a share of the building's value. */
	margin: number;
}

/** An appraisal broken into the figures diagnostics show, in currency units, unrounded. */
export interface Appraisal {
	/** Monthly rent collected once open. */
	revenue: number;
	/** Monthly revenue less the owner's costs and ground rent; negative for an operating loss. */
	income: number;
	/** Income over the lease, discounted to the start of construction. */
	value: number;
	/** Interest on the construction outlay. */
	financing: number;
	/** Construction, earthworks and financing. */
	cost: number;
	/**
	 * The most the developer can pay for the land and keep its margin; negative when the
	 * building is worth less than it costs, which no ask can meet.
	 */
	bid: number;
}

/** The units of a market a developer expects to be filled, counted in homes or m². */
export interface VacancyInput {
	/** Units standing and operating. */
	stock: number;
	/** Units standing empty now. */
	vacant: number;
	/** Units other developers have started. */
	underConstruction: number;
	/** Households or firms looking for a unit beyond those already housed. */
	seekers: number;
	/** Units this building would add. */
	added: number;
}

/** The monthly rate that compounds to `annualRate` over a year. */
export function monthlyRate(annualRate: number): number {
	return (1 + annualRate) ** (1 / MONTHS_PER_YEAR) - 1;
}

/**
 * Present value of one currency unit received at the end of each of `months` months, at
 * `rate` a month; a term that has ended is worth nothing.
 */
export function annuityFactor(rate: number, months: number): number {
	if (months <= 0) return 0;
	if (rate === 0) return months;
	return (1 - (1 + rate) ** -months) / rate;
}

/** Interest on `outlay` borrowed at `rate` a month, drawn evenly over the construction months. */
export function financingCost(outlay: number, rate: number, constructionMonths: number): number {
	return outlay * ((1 + rate) ** (constructionMonths * AVERAGE_DRAW_SHARE) - 1);
}

/**
 * The share of a market's units left empty once seekers fill what stands and what is coming,
 * this building included. A developer stops when its own homes would stand empty, so supply
 * follows demand without a fixed cap on starts.
 */
export function expectedVacancy(input: VacancyInput): number {
	let total = input.stock + input.underConstruction + input.added;
	if (total <= 0) return 0;
	let occupied = Math.min(total, input.stock - input.vacant + Math.max(0, input.seekers));
	return (total - occupied) / total;
}

/**
 * Appraises one building on one parcel. The bid is the residual land value: the building's
 * value less the developer's margin and every cost of putting it up.
 */
export function appraise(input: AppraisalInput): Appraisal {
	let revenue =
		input.rentableArea * input.rentPerSquareMeter * (1 - input.vacancy) * input.efficiency;
	let income = revenue - input.monthlyCosts - input.groundRent;
	let value = income * annuityFactor(input.monthlyDiscountRate, input.leaseMonths);
	let outlay = input.constructionCost + input.earthworks;
	let financing = financingCost(outlay, input.monthlyDiscountRate, input.constructionMonths);
	let cost = outlay + financing;
	let bid = value / (1 + input.margin) - cost;
	return { revenue, income, value, financing, cost, bid };
}
