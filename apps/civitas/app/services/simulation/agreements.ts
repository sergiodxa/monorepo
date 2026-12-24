/**
 * Agreements between governments: one party proposes a monthly transfer, the other accepts or
 * rejects it, and the public-finance system pays each accepted month. A simulated party answers
 * at once by a stated rule, so the player always learns why an offer was taken or refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FirmRequestTerms } from "./firm-requests";
import type { BulkWaterTerms } from "./regional-water";
import type { WorldState } from "./types";
import type { World } from "./world";

import { payForBuilding } from "./capital-fund";
import { controlledGovernments } from "./control";
import { instalmentFor, MARKET_BASE_RATE, quoteLoan } from "./debt";
import { lastMonthBudget } from "./governance";
import { inNeighbourCore, landHolder, surroundingTerritory, territoryIndex } from "./limits";
import { toCentavos } from "./money";
import { CITY_SHARE_MINIMUM, finishBasinWorks, startBasinWorks } from "./river-basin";

/** A monthly payment from one government to another, for a fixed number of months. */
export interface TransferTerms {
	payer: string;
	payee: string;
	/** Centavos paid each month. */
	amount: number;
	months: number;
}

/**
 * Each kind of agreement and the terms it carries. A new kind adds its terms here and its rules
 * to `AGREEMENT_RULES`, so proposing, answering and settling it need no other change.
 */
export interface AgreementKinds {
	transfer: TransferTerms;
	cession: CessionTerms;
	interconnection: InterconnectionTerms;
	"bulk-water": BulkWaterTerms;
	outfall: OutfallTerms;
	"waste-collection": WasteCollectionTerms;
	"firm-request": FirmRequestTerms;
	"river-basin": RiverBasinTerms;
}

/**
 * The province building works that treat the sewage its towns upstream send the river, with the
 * city paying its share in monthly instalments while they go up.
 */
export interface RiverBasinTerms {
	/** The government that builds and runs the works, and pays the rest. */
	province: string;
	/** The city's government, which pays its share. */
	city: string;
	/** Centavos the works cost in all. */
	cost: number;
	/** The city's share of the cost, from 0 to 1. */
	share: number;
	years: number;
}

/**
 * Leave from the government holding a stretch of shore for a city's sewage outfall on it; it
 * holds while the outfall stands and costs nothing beyond the right of way paid when it is built.
 */
export interface OutfallTerms {
	/** The government holding the shore, which grants the leave. */
	grantor: string;
	/** The city's government, which builds and runs the outfall. */
	grantee: string;
	/** Where the outfall stands. */
	site: { x: number; y: number; width: number; height: number };
}

/**
 * A region collecting and burying the city's waste wherever the city's own trucks do not, billed
 * at each month's close for the tonnes it took; it holds until a party ends it.
 */
export interface WasteCollectionTerms {
	/** The government whose crews and landfill take the waste, paid for it. */
	provider: string;
	/** The government whose city's waste it is, which pays. */
	client: string;
	/** Currency units a tonne. */
	pricePerTonne: number;
}

/**
 * A region's leave for a city to build on a technology before its era brings it, such as a
 * large grid contract; it holds for the months agreed and costs nothing beyond what is built.
 */
export interface InterconnectionTerms {
	/** The government granting access, which runs the region's grid. */
	grantor: string;
	/** The government that may build. */
	grantee: string;
	technology: string;
	months: number;
}

/**
 * Land handed from one government's territory to another's, for a price paid at once or in
 * monthly instalments; the land changes hands as soon as the cession is accepted.
 */
export interface CessionTerms {
	/** The government ceding the land, paid the price. */
	from: string;
	/** The government receiving it, which pays. */
	to: string;
	/** The territory the land belonged to: the seller's own, or a city it governs. */
	territory: string;
	/** Each tile as `y × width + x`. */
	tiles: number[];
	/** Centavos in all. */
	price: number;
	/** What the seller asked, in centavos; the price must reach it. */
	asking: number;
	/** Instalments, 1 for a single payment on acceptance. */
	months: number;
	/**
	 * Yearly interest on what is still owed, and the level payment that clears it over `months`,
	 * in centavos; a cession agreed before land carried interest has neither and pays the price
	 * in equal parts.
	 */
	rate?: number;
	instalment?: number;
}

/** Yearly interest added to the city's borrowing rate for each year of a land payment plan. */
export const LAND_TERM_PREMIUM = 0.002;

/** The term a land plan's debt load is priced at, so every term starts from one market rate. */
export const LAND_REFERENCE_MONTHS = 120;

/** What paying `price` centavos over `months` costs: its rate, level instalment and totals. */
export interface LandPlan {
	months: number;
	rate: number;
	instalment: number;
	total: number;
	interest: number;
}

/**
 * The plan for paying `price` centavos for land over `months`: at once costs the price, and in
 * instalments the market's rate for `government` on that sum over `LAND_REFERENCE_MONTHS` (its
 * base rate before any month of revenue has closed), plus `LAND_TERM_PREMIUM` a year of term.
 */
export function landPlan(
	state: Pick<WorldState, "debt" | "agreements">,
	government: string,
	price: number,
	months: number,
): LandPlan {
	if (months <= 1) return { months: 1, rate: 0, instalment: price, total: price, interest: 0 };
	let quoted =
		(state.debt.revenue[government] ?? []).length === 0
			? MARKET_BASE_RATE
			: quoteLoan(state, government, price, LAND_REFERENCE_MONTHS).rate;
	let rate = quoted + (LAND_TERM_PREMIUM * months) / 12;
	let instalment = instalmentFor(price, rate, months);
	let total = instalment * months;
	return { months, rate, instalment, total, interest: total - price };
}

/**
 * The land `government` is still paying for in instalments: each plan's monthly payment and what
 * remains of it, and their sums, which weigh on its budget like a loan's.
 */
export function landPlansOf(
	state: Pick<WorldState, "agreements">,
	government: string,
): { monthly: number; remaining: number; plans: AgreementOf<"cession">[] } {
	let plans = Object.values(state.agreements).filter(
		(agreement): agreement is AgreementOf<"cession"> =>
			agreement.kind === "cession" &&
			agreement.status === "active" &&
			agreement.terms.to === government,
	);
	let monthly = 0;
	let remaining = 0;
	for (let plan of plans) {
		let left = plan.terms.months - plan.monthsPaid;
		let each = plan.terms.instalment ?? Math.floor(plan.terms.price / plan.terms.months);
		monthly += each;
		remaining += each * left;
	}
	return { monthly, remaining, plans };
}

/** A kind of agreement. */
export type AgreementKind = keyof AgreementKinds;

/**
 * Why a party accepted or rejected a proposal. A simulated payee takes any funds; a simulated
 * payer pays only out of last month's surplus; a party the player controls answers for itself.
 */
export type ResponseReason =
	| "receives-funds"
	| "surplus-covers"
	| "no-surplus"
	| "meets-asking"
	| "below-asking"
	| "core-land"
	| "demand-covers"
	| "demand-short"
	| "sells-water"
	| "nowhere-else-to-drain"
	| "co-funds-basin"
	| "basin-share-short"
	| "city-discharges-raw"
	| "player";

/** A party's answer to a proposal, with the measurement its rule compared, in centavos. */
export interface AgreementResponse {
	by: string;
	accepted: boolean;
	reason: ResponseReason;
	measured?: number;
	threshold?: number;
}

/** What every agreement records from its proposal to its end, whatever its kind. */
interface AgreementRecord {
	id: string;
	proposer: string;
	counterparty: string;
	proposedAt: number;
	status: "proposed" | "active" | "rejected" | "ended";
	response?: AgreementResponse;
	/** Months settled so far. */
	monthsPaid: number;
	/** Centavos a payer owed and could not pay; a short month still counts as settled. */
	shortfall: number;
	endedAt?: number;
	endReason?: "completed" | "terminated" | "lapsed";
}

/** An agreement of one kind, with that kind's terms. */
export interface AgreementOf<Kind extends AgreementKind> extends AgreementRecord {
	kind: Kind;
	terms: AgreementKinds[Kind];
}

/** An agreement of any kind, told apart by `kind`. */
export type Agreement = { [Kind in AgreementKind]: AgreementOf<Kind> }[AgreementKind];

/** How one kind of agreement behaves once proposed. */
export interface AgreementRules<Kind extends AgreementKind> {
	/** How a counterparty the player does not control answers, by a rule it can state. */
	respond: (world: World, agreement: AgreementOf<Kind>) => AgreementResponse;
	/** What taking effect does at once, such as handing over land; nothing when absent. */
	start?: (world: World, agreement: AgreementOf<Kind>) => void;
	/** One month in force; it ends the agreement by calling `complete` after the last. */
	settle: (world: World, agreement: AgreementOf<Kind>) => void;
}

/**
 * The rules of every kind. A transfer's payee accepts any funds, its payer pays only out of last
 * month's surplus, and each month moves the amount until the term runs out. A government sells
 * the cities under it bulk water, billed each month for what their stations drew.
 */
export const AGREEMENT_RULES: { readonly [Kind in AgreementKind]: AgreementRules<Kind> } = {
	transfer: {
		respond: transferResponse,
		settle(world, agreement) {
			let { payer, payee, amount, months } = agreement.terms;
			pay(world, agreement, payer, payee, amount, "transfer");
			if (agreement.monthsPaid >= months) complete(world, agreement);
		},
	},
	cession: {
		respond: cessionResponse,
		start(world, agreement) {
			let { to, tiles } = agreement.terms;
			let limits = world.data.limits;
			let jurisdiction = world.data.governments[to]?.jurisdiction;
			if (limits !== undefined && jurisdiction !== undefined) {
				let { width } = world.data.config;
				let points = tiles.map((index) => ({ x: index % width, y: Math.floor(index / width) }));
				world.setTiles("territory", points, territoryIndex(limits, jurisdiction));
			}
			shrinkNeighbour(world, agreement.terms);
			payInstalment(world, agreement);
		},
		settle: payInstalment,
	},
	"waste-collection": {
		respond: (_world, agreement) => ({
			by: agreement.counterparty,
			accepted: true,
			reason: "receives-funds",
		}),
		settle(world, agreement) {
			let { provider, client, pricePerTonne } = agreement.terms;
			let tonnes = world.data.waste?.regionalLastMonth ?? 0;
			let amount = Math.round(tonnes * pricePerTonne * 100);
			pay(world, agreement, client, provider, amount, "waste-collection");
		},
	},
	interconnection: {
		respond: interconnectionResponse,
		settle(world, agreement) {
			agreement.monthsPaid += 1;
			if (agreement.monthsPaid >= agreement.terms.months) complete(world, agreement);
		},
	},
	"firm-request": {
		respond: (_world, agreement) => ({
			by: agreement.counterparty,
			accepted: false,
			reason: "player",
		}),
		start: (world, agreement) => complete(world, agreement),
		settle() {},
	},
	outfall: {
		respond: (_world, agreement) => ({
			by: agreement.counterparty,
			accepted: true,
			reason: "nowhere-else-to-drain",
		}),
		settle() {},
	},
	"river-basin": {
		respond: basinResponse,
		start: (world, agreement) => startBasinWorks(world, agreement.terms.years),
		settle(world, agreement) {
			let { city, province, cost, share, years } = agreement.terms;
			let months = years * 12;
			let instalment = Math.round((cost * share) / months);
			pay(world, agreement, city, province, instalment, "co-funding");
			if (agreement.monthsPaid >= months) {
				finishBasinWorks(world);
				complete(world, agreement);
			}
		},
	},
	"bulk-water": {
		respond: (_world, agreement) => ({
			by: agreement.counterparty,
			accepted: true,
			reason: "sells-water",
		}),
		settle(world, agreement) {
			let { buyer, seller, pricePerCubicMetre, years } = agreement.terms;
			let account = world.data.governments[buyer]?.account ?? "";
			let delivered = world.data.meter.closed.bulkWater?.[account] ?? 0;
			pay(
				world,
				agreement,
				buyer,
				seller,
				toCentavos(delivered * pricePerCubicMetre),
				"bulk-water",
			);
			if (agreement.monthsPaid >= years * 12) complete(world, agreement);
		},
	},
};

/** Share of what its sewers collect a city may send out raw and still count as treating it. */
export const RAW_TOLERATED = 0.05;

/**
 * The province builds the basin's works when the city pays at least `CITY_SHARE_MINIMUM` of them
 * and already treats its own sewage, sending at most `RAW_TOLERATED` of what it collects out raw.
 */
function basinResponse(world: World, agreement: AgreementOf<"river-basin">): AgreementResponse {
	let by = agreement.counterparty;
	let { share } = agreement.terms;
	if (share < CITY_SHARE_MINIMUM) {
		return {
			by,
			accepted: false,
			reason: "basin-share-short",
			measured: share,
			threshold: CITY_SHARE_MINIMUM,
		};
	}
	let sanitation = world.data.stats.sanitation;
	let raw = sanitation?.untreated ?? 0;
	let allowed = RAW_TOLERATED * (sanitation?.collected ?? 0);
	if (raw > allowed) {
		return {
			by,
			accepted: false,
			reason: "city-discharges-raw",
			measured: raw,
			threshold: allowed,
		};
	}
	return { by, accepted: true, reason: "co-funds-basin" };
}

/** The technologies the region grants access to ahead of their era. */
export const INTERCONNECTION_TECHNOLOGIES: ReadonlyArray<string> = ["regional-interconnection"];

/**
 * The government that runs the region's grid around the city, which grants interconnection: the
 * holder of the territory the city's neighbours belong to, or of its own parent territory.
 */
export function regionalGrantor(world: World): string | null {
	let region = surroundingTerritory(
		world.data.territories,
		world.municipality,
		Object.values(world.data.aggregates),
	);
	return landHolder(world, region)?.id ?? null;
}

/** kW a city must already draw before the region connects it at a grid contract L's scale. */
export const INTERCONNECTION_DEMAND = 100_000;

/**
 * How the region answers a request for interconnection: it accepts once the city draws at least
 * `INTERCONNECTION_DEMAND`, the whole output of the largest contract it offers without one.
 */
function interconnectionResponse(
	world: World,
	agreement: AgreementOf<"interconnection">,
): AgreementResponse {
	let by = agreement.counterparty;
	let measured = Math.round(world.data.stats.electricity.demand);
	let accepted = measured >= INTERCONNECTION_DEMAND;
	return {
		by,
		accepted,
		reason: accepted ? "demand-covers" : "demand-short",
		measured,
		threshold: INTERCONNECTION_DEMAND,
	};
}

/**
 * The technologies agreements in force let `government` build on ahead of their era. A building
 * started under one keeps its technology after the agreement ends.
 */
export function grantedTechnologies(world: World, government: string): string[] {
	return Object.values(world.data.agreements).flatMap((agreement) =>
		agreement.kind === "interconnection" &&
		agreement.status === "active" &&
		agreement.terms.grantee === government
			? [agreement.terms.technology]
			: [],
	);
}

/**
 * How a seller answers a cession: never for a neighbouring city's built-up core, and otherwise
 * when the price reaches what it asked.
 */
function cessionResponse(world: World, agreement: AgreementOf<"cession">): AgreementResponse {
	let by = agreement.counterparty;
	let { price, asking, tiles } = agreement.terms;
	let { width } = world.data.config;
	let core = tiles.some((index) =>
		inNeighbourCore(world, { x: index % width, y: Math.floor(index / width) }),
	);
	if (core) return { by, accepted: false, reason: "core-land" };
	let accepted = price >= asking;
	return {
		by,
		accepted,
		reason: accepted ? "meets-asking" : "below-asking",
		measured: price,
		threshold: asking,
	};
}

/** Square metres in one tile. */
const TILE_AREA = 100;

/**
 * One month of a plan with interest: the interest on the land still owed, booked as interest like
 * a loan's, then the rest of the level payment toward the land, all of it in the last month. What
 * the payer cannot cover adds to the shortfall.
 */
function payWithInterest(
	world: World,
	agreement: AgreementOf<"cession">,
	rate: number,
	level: number,
): void {
	let { from, to, price, months, territory } = agreement.terms;
	let owed = price;
	for (let month = 0; month < agreement.monthsPaid; month++) {
		owed -= Math.min(owed, level - Math.round((owed * rate) / 12));
	}
	let interest = Math.round((owed * rate) / 12);
	let last = agreement.monthsPaid === months - 1;
	let principal = last ? owed : Math.min(owed, level - interest);
	let payer = world.data.governments[to]?.account ?? "";
	let payee = world.data.governments[from]?.account ?? "";
	let reason = world.data.aggregates[territory] !== undefined ? "land-cession" : "land-purchase";
	let paid = world.transfer(payer, payee, interest, "interest");
	paid += payForBuilding(world, payer, payee, principal, reason);
	agreement.shortfall += interest + principal - paid;
	agreement.monthsPaid += 1;
}

/**
 * Takes land a neighbouring city ceded out of the land it has left to build on, so its growth
 * slows by what the playable city gained; province land changes nothing.
 */
function shrinkNeighbour(world: World, terms: CessionTerms): void {
	let city = world.data.aggregates[terms.territory];
	if (city === undefined) return;
	let hectares = (terms.tiles.length * TILE_AREA) / 10_000;
	city.developableLand = Math.max(0, city.developableLand - hectares);
}

/**
 * Pays the next instalment of a cession and ends it once the last is paid: a plan with interest
 * pays it on what is still owed and the rest toward the land, an older plan the price in equal
 * parts, the last one carrying what rounding left. The land is paid from the buyer's capital
 * fund first, since land is what the fund keeps premiums for; interest comes from the treasury.
 */
function payInstalment(world: World, agreement: AgreementOf<"cession">): void {
	let { from, to, price, months, rate, instalment: level } = agreement.terms;
	if (agreement.monthsPaid >= months) return complete(world, agreement);
	if (rate !== undefined && level !== undefined && rate > 0) {
		payWithInterest(world, agreement, rate, level);
		if (agreement.monthsPaid >= months) complete(world, agreement);
		return;
	}
	let instalment = Math.floor(price / months);
	let last = agreement.monthsPaid === months - 1;
	let amount = last ? price - instalment * (months - 1) : instalment;
	let neighbour = world.data.aggregates[agreement.terms.territory] !== undefined;
	let buyer = world.data.governments[to]?.account ?? "";
	let seller = world.data.governments[from]?.account ?? "";
	let reason = neighbour ? "land-cession" : "land-purchase";
	let paid = payForBuilding(world, buyer, seller, amount, reason);
	agreement.shortfall += amount - paid;
	agreement.monthsPaid += 1;
	if (agreement.monthsPaid >= months) complete(world, agreement);
}

/**
 * How a simulated counterparty answers a transfer: as payee it accepts, and as payer it accepts
 * only when last month's budget left a surplus at least the monthly amount.
 */
function transferResponse(world: World, agreement: AgreementOf<"transfer">): AgreementResponse {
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

/** The rules of `agreement`'s own kind. */
function rulesOf<Kind extends AgreementKind>(agreement: AgreementOf<Kind>): AgreementRules<Kind> {
	return AGREEMENT_RULES[agreement.kind] as unknown as AgreementRules<Kind>;
}

/** How a counterparty the player does not control answers `agreement`, by its kind's rule. */
export function simulatedResponse(world: World, agreement: Agreement): AgreementResponse {
	return rulesOf<AgreementKind>(agreement).respond(world, agreement);
}

/**
 * Records a proposal. A counterparty the player does not control answers it at once by its rule;
 * one the player controls leaves it proposed until a `respond-agreement` command answers it.
 */
export function proposeAgreement<Kind extends AgreementKind>(
	world: World,
	proposer: string,
	counterparty: string,
	kind: Kind,
	terms: AgreementKinds[Kind],
): AgreementOf<Kind> {
	let record: AgreementOf<Kind> = {
		id: world.nextId("ag"),
		kind,
		proposer,
		counterparty,
		terms,
		proposedAt: world.data.time,
		status: "proposed",
		monthsPaid: 0,
		shortfall: 0,
	};
	let agreement = record as unknown as Agreement;
	world.data.agreements[agreement.id] = agreement;
	if (!controlledGovernments(world.data).includes(counterparty)) {
		answer(world, agreement, simulatedResponse(world, agreement));
	}
	world.changes.push({ type: "agreement", agreement: structuredClone(agreement) });
	return record;
}

/**
 * Applies an answer: an accepted proposal takes effect at once, as its kind says, and settles
 * from the next month's close.
 */
export function answer(world: World, agreement: Agreement, response: AgreementResponse): void {
	agreement.response = response;
	agreement.status = response.accepted ? "active" : "rejected";
	if (response.accepted) rulesOf<AgreementKind>(agreement).start?.(world, agreement);
}

/** Ends an active agreement on a party's word; months already settled stay settled. */
export function terminateAgreement(world: World, agreement: Agreement): void {
	agreement.status = "ended";
	agreement.endedAt = world.data.time;
	agreement.endReason = "terminated";
	world.changes.push({ type: "agreement", agreement: structuredClone(agreement) });
}

/** Ends an agreement whose term has run out. */
export function complete(world: World, agreement: AgreementRecord): void {
	agreement.status = "ended";
	agreement.endedAt = world.data.time;
	agreement.endReason = "completed";
}

/**
 * Moves `amount` centavos for one month of `agreement` and counts the month: a payer short of
 * money pays what it has, and the rest is recorded as the agreement's shortfall.
 */
export function pay(
	world: World,
	agreement: AgreementRecord,
	payer: string,
	payee: string,
	amount: number,
	reason: string,
): void {
	let from = world.data.governments[payer]?.account ?? "";
	let to = world.data.governments[payee]?.account ?? "";
	let paid = world.transfer(from, to, amount, reason);
	agreement.shortfall += amount - paid;
	agreement.monthsPaid += 1;
}

/** Settles one month of every active agreement, in id order, by each one's kind. */
export function settleAgreements(world: World): void {
	let ids = Object.keys(world.data.agreements).sort();
	for (let id of ids) {
		let agreement = world.data.agreements[id];
		if (agreement === undefined || agreement.status !== "active") continue;
		rulesOf<AgreementKind>(agreement).settle(world, agreement);
		world.changes.push({ type: "agreement", agreement: structuredClone(agreement) });
	}
}

/**
 * The agreement of `kind` in force between `government` and anyone, the oldest first; undefined
 * when none is. Systems read it to know whether what the agreement provides is flowing.
 */
export function activeAgreement<Kind extends AgreementKind>(
	world: World,
	government: string,
	kind: Kind,
): AgreementOf<Kind> | undefined {
	let found = Object.values(world.data.agreements)
		.filter(
			(agreement) =>
				agreement.kind === kind &&
				agreement.status === "active" &&
				(agreement.proposer === government || agreement.counterparty === government),
		)
		.sort((a, b) => a.proposedAt - b.proposedAt || a.id.localeCompare(b.id))[0];
	return found as AgreementOf<Kind> | undefined;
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
