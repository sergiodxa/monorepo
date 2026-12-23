/**
 * Why the city is the way it is: each system's latest structured record of what it measured and
 * decided, and the catalogue messages built from them. Records observe the simulation and are rebuilt as
 * systems run, so a restored world reports again from its first ticks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TransitReport } from "./bus-advice";
import type { CareKind } from "./care-kinds";
import type { ZoneName } from "./catalog";
import type { WorstStretch } from "./congestion";
import type { ExposureBurden } from "./exposure-care";
import type { WellQuality } from "./groundwater";
import type { HouseholdBudget } from "./households";
import type { NitrateSources } from "./hydrology";
import type { InlandCoast } from "./limits";
import type { LitterReport } from "./litter";
import type { Message } from "./messages";
import type { OilShockKind } from "./oil";
import type { CommuteOpinionReport, DistrictCommuteOpinion } from "./opinion";
import type { RenewalCandidate } from "./renewal";
import type { RiverGrade, RiverReach } from "./river-quality";
import type { ServiceAccess } from "./service-pull";
import type { WasteReport } from "./waste";

import { explainTransit } from "./bus-advice";
import { message } from "./messages";
import { CARE_WEIGHT, REPUTE_NOTICED, SCHOOL_WEIGHT, WASTE_WEIGHT } from "./service-pull";
import { streetLabel } from "./streets";

/** Why a zoned lot stays empty, checked in this order: the first that applies is its reason. */
export type LotBlock = "no-road" | "site" | "no-demand" | "electricity" | "water" | "funds";

/** A network's load against what it can deliver, in kW or m³ a day. */
export interface Load {
	committed: number;
	available: number;
}

/** The lots a zone holds for its smallest building type, and why each stands empty. */
export interface LotSurvey {
	/** Non-overlapping lots, taken row by row, that are free of buildings and roads. */
	lots: number;
	blocked: Partial<Record<LotBlock, number>>;
	/** Lots nothing blocks, which developers leave for a later day. */
	open: number;
	/** The type the lots are sized for, and what its load and cost would be. */
	type: string;
	electricity: Load & { needed: number };
	water: Load & { needed: number };
	/** Developers' funds and the type's cost, in whole centavos. */
	funds: { balance: number; cost: number };
}

/** One zone kind's day of private development. */
export interface DevelopmentReport {
	zone: ZoneName;
	market: "housing" | "retail" | "industry";
	/** What the market would absorb, in residents for housing and jobs otherwise. */
	demand: number;
	/** Buildings started today, by type id. */
	started: Record<string, number>;
	/** Why nothing started; null on a day something did. */
	survey: LotSurvey | null;
	/** Why nothing taller than the lowest tier started where the plan allows it; absent otherwise. */
	taller?: TallerSurvey;
	/**
	 * Lots developers wanted for buildings that need a sewer and found none reaching, on a day
	 * no such building started in the zone, with the neighbourhood holding most of them; absent
	 * otherwise.
	 */
	sewer?: { lots: number; neighbourhood: string; waiting: Record<string, number> };
}

/**
 * What a developer lacks for a taller building: demand to fill it, network room, funds, a lot
 * large enough, ground that carries it, a sewer, or land worth enough to pay for building up.
 */
export type TallerBlock =
	| "demand"
	| "electricity"
	| "water"
	| "funds"
	| "lot"
	| "soil"
	| "sewer"
	| "land-value";

/** The tallest type a zone's density allows and the first thing that kept it from starting. */
export interface TallerSurvey {
	type: string;
	floors: number;
	block: TallerBlock;
}

/** What held the week's arrivals back, or `chosen` when movers prefer the city. */
export type ArrivalCause = "chosen" | "no-vacant-dwelling" | "no-open-job" | "region-pays-better";

/** What made households leave this week; null when nobody had a reason. */
export type DepartureCause =
	| "region-pays-better"
	| "savings-exhausted"
	| "services-missing"
	| "priced-out"
	| "waste-uncollected"
	| null;

/** One week's migration and the numbers behind it. */
export interface MigrationReport {
	arrivals: number;
	departures: number;
	arrival: {
		cause: ArrivalCause;
		/** The newcomer's month, or null with no vacant dwelling. */
		budget: HouseholdBudget | null;
		referenceIncome: number;
		/** Share of the households able to move who chose the city. */
		share: number;
		vacantDwellings: number;
		/** Local jobs residents could take and regional jobs left to commute to. */
		openJobs: number;
		/** Households the city has both a dwelling and jobs for. */
		movers: number;
	};
	/** Pupils seated and care given as shares, and how much they cut arrivals and add departures. */
	services: ServiceAccess;
	/** Pupils with no school within reach, and whether school buses already extend that reach. */
	unreached: { pupils: number; buses: boolean };
	/** Each kind of care residents went without, were sent elsewhere for, or the city has idle. */
	care?: CareShortfall[];
	/** The extra care long exposure to dirty air and noise adds, by source, when the game counts it. */
	exposure?: ExposureBurden;
	departure: {
		cause: DepartureCause;
		/** A working resident household's month, or null when nobody lives in the city. */
		budget: HouseholdBudget | null;
		/** What the region pays a household a month above the city; negative when the city leads. */
		regionLead: number;
		paybackMonths: number;
		movingCost: number;
		/** Households' savings per household, in currency units. */
		savings: number;
		/** A month of rent, bills and service costs, in currency units. */
		livingCost: number;
		unemployed: number;
		/**
		 * Residents of each class, poorest first, paying more of their income in rent than the game's
		 * housing pressure lets them bear, with no cheaper home within reach of work.
		 */
		pricedOut: number[];
		/** The rent level's multiple from a shortage of homes. */
		scarcity: number;
	};
}

/** One connected network component of a utility. */
export interface ComponentReport {
	network: number;
	/** Whether the regional highway enters it, so it can import. */
	regional: boolean;
	produced: number;
	/** What its operating sources make at their rating, powered or not. */
	rated: number;
	imported: number;
	importCapacity: number;
	demand: number;
	/** Share of the component's demand that is met. */
	served: number;
	/** What its lines lost on the way, in the utility's rate unit. */
	losses: number;
	/** Segments carrying their full capacity, which leave the consumers beyond them short. */
	full: string[];
	/** The design that would carry more than the first full segment's, to relay it in. */
	relay: string | null;
	/** Segments whose failure would split the component: its single points of failure. */
	bridges: string[];
}

/**
 * The river's share of the month and what river intakes could pump at full capacity, in m³ a
 * day; when capacity passes the allowance, every river intake runs at the same reduced share.
 */
export interface RiverReport {
	allowance: number;
	/** What the river allows in a dry month, the figure developers plan new buildings on. */
	firm: number;
	capacity: number;
	/** The share of the city's water demand met this hour. */
	served: number;
}

/** A utility's components, in kW for electricity and m³ a day for water. */
export interface UtilityReport {
	utility: "electricity" | "water";
	components: ComponentReport[];
	/** Components solved this hour; the others kept their last solution, their inputs unchanged. */
	solved: number;
	/** Water only, while operating intakes draw on the river. */
	river?: RiverReport;
	/** Operating sources that touch no line at all, so they feed nothing; absent when none. */
	unjoined?: number;
}

/** One line of the month's books, as a positive amount in whole centavos. */
export interface Flow {
	account: "treasury" | "households" | "businesses";
	reason: string;
	amount: number;
}

/**
 * The fuel market's month and the city's exposure to it, for the advisors: what moved the oil
 * price, what fuel cost the treasury and households, and how far a subsidy holds back electric cars.
 */
export interface FuelReport {
	/** The shock that began this month; null with none. */
	shock: OilShockKind | null;
	/** The oil price's signed change over the month just closed. */
	monthChange: number;
	/** The oil price's signed change against three months before; null without a record then. */
	quarterChange: number | null;
	/** The treasury's fuel and gas spending over its expenses last month, 0 to 1. */
	treasuryShare: number;
	/** Centavos the treasury spent last month on fuel, gas and fuel policy. */
	treasuryAmount: number;
	/** Points of new-car electric share a fuel subsidy costs; 0 with none. */
	subsidyDrag: number;
	/** Households' fuel spending's signed change against three months before; null without a record. */
	householdsChange: number | null;
	/** Centavos households spent last month on fuel and fuel tax. */
	householdsAmount: number;
}

/** The share of last month's oil or household fuel change beyond which advisors speak. */
const FUEL_ALARM = 0.25;

/** The share of the treasury's expenses going to fuel beyond which it counts as exposed. */
const TREASURY_EXPOSED = 0.15;

/** Points of electric share a subsidy must cost before the advisors name it. */
const NOTABLE_DRAG = 0.05;

/** The month's largest movements of the city's own accounts. */
export interface EconomyReport {
	inflows: Flow[];
	outflows: Flow[];
	/**
	 * What a local job paid this month as a multiple of the basic wage; workers holding a
	 * qualification some post asks for who work in posts that need less; and each
	 * qualification's posts with how many a holder fills, all by qualification.
	 * The economy fills it at every month's close.
	 */
	wages?: {
		average: number;
		/** The basic wage a month, in centavos, so `average × basic` is what the average job pays. */
		basic: number;
		unused: Record<string, number>;
		posts: Record<string, { asked: number; filled: number }>;
	};
	/**
	 * The share of household spending the city's shops took this month, and what was spent in
	 * the region instead, in centavos.
	 */
	shopping?: { local: number; away: number };
}

/** One asset that failed this month and what its repair cost its owner. */
export interface FailureRecord {
	asset: "building" | "road-segment";
	id: string;
	/** The building type or road design. */
	kind: string;
	/** In centavos. */
	cost: number;
}

/** The month's wear, maintenance and breakdowns, as the reliability system closed it. */
export interface ReliabilityReport {
	/** Assets with a condition, and their mean condition in thousandths. */
	buildings: { count: number; condition: number };
	roads: { count: number; condition: number };
	/** Public maintenance paid and needed this month, in centavos; the gap is the backlog. */
	maintenance: { paid: number; needed: number };
	/** Road segments patched and resurfaced this month, and what the works cost in centavos. */
	works: { patched: number; resurfaced: number; cost: number };
	/**
	 * Road segments with potholes at the month's close, those broken up, and the car repairs
	 * households paid for driving them this month, in centavos.
	 */
	potholes: { segments: number; broken: number; carDamage: number };
	/**
	 * The potholed segment trucks overload most: its street as reports name it, its truck passes
	 * a day and those its pavement carries without extra wear. Absent when trucks overload none.
	 */
	trucks?: { segment: string; street: string; passes: number; built: number };
	failures: FailureRecord[];
	/** Plants and road segments still out of service at the month's close. */
	outOfService: { buildings: number; roads: number };
}

/** Every system's latest record; a system that has not run yet holds its empty value. */
export interface Diagnostics {
	development: DevelopmentReport[];
	/** The regional network's water committed to buildings against what a dry month supplies. */
	waterPlan: Load | null;
	/** Where the sea lies when the city has no shore of its own; null when it has one. */
	coast: InlandCoast | null;
	migration: MigrationReport | null;
	utilities: UtilityReport[];
	economy: EconomyReport | null;
	reliability: ReliabilityReport | null;
	renewal: RenewalCandidate[];
	/** Null in a game that never priced fuel. */
	fuel: FuelReport | null;
	/** The player's buildings opened since the month began that cost more than the surplus left. */
	openings: OpeningReport[];
	/** The last day's waste collection; null in a game without waste. */
	waste: WasteReport | null;
	/** The bus lines' last week and the corridor proposed for a line; null in a city without. */
	transit: TransitReport | null;
	/** The month's street litter; null in a game without it, until its first month. */
	litter: LitterReport | null;
	/** The stretch whose queue costs the morning peak the most, under the calibrated traffic. */
	traffic: { worst: WorstStretch | null } | null;
	/** Residents' last judgement of their commute; null in a game that leaves it out. */
	commute: CommuteOpinionReport | null;
	/** The river's water at the day's noon; null without sanitation or a river. */
	riverQuality: RiverQualityReport | null;
	/** The water wells draw, as the month closed; null where groundwater is even. */
	groundwaterQuality: GroundwaterQualityReport | null;
}

/** The water the wells draw, for their cards and the groundwater view. */
export interface GroundwaterQualityReport {
	/** mg/L of nitrate in the aquifer the wells pump. */
	nitrate: number;
	/** kg of nitrate a day reaching it from cesspits and from dumps. */
	sources: NitrateSources;
	/** Each well's water and treatment, by building id. */
	wells: Record<string, WellQuality>;
}

/** How the river's water reads today, for a map and the cards of what draws from it. */
export interface RiverQualityReport {
	/** mg/L at every column the river spans, westmost first from `start`. */
	profile: { start: number; bod: number[] };
	/** Every 100 m stretch, westmost first, with its first and last column, mg/L and grade. */
	reaches: RiverReach[];
	/** Each water intake on the river, by building id: its upkeep factor for treatment, 1 to 2. */
	intakes: Record<string, { treatment: number; grade: RiverGrade }>;
	/**
	 * The river where it enters: mg/L now and once a basin agreement's works treat 95%, the
	 * upstream residents whose sewage reaches it, the share treated, and the works' cost in dollars.
	 */
	upstream: { bod: number; agreedBod: number; residents: number; treated: number; cost: number };
	/**
	 * Canals dug, with their tiles as `y × width + x`, their mouths, and for a still one (a single
	 * mouth) its water's mg/L and grade; null while it flows with the river. Absent before any.
	 */
	canals?: Array<{
		id: string;
		tiles: number[];
		mouths: number;
		stillSince?: number;
		bod: number | null;
		grade: RiverGrade | null;
	}>;
}

/** A building that opened costing more a month than the last month's running surplus, in currency. */
export interface OpeningReport {
	building: string;
	/** Upkeep and staff wages a month. */
	cost: number;
	surplus: number;
}

/** One kind of care in a month: units left untreated, sent to the province, and idle in the city. */
export interface CareShortfall {
	kind: CareKind;
	unmet: number;
	referred: number;
	/** Capacity standing idle until the module it depends on opens on the same provider. */
	blocked: number;
	/** The first month residents travelled to another town for a hospital bed. */
	firstReferral: boolean;
}

/** The records and what they tell a player, as catalogue messages. */
export interface DiagnosticsSummary extends Diagnostics {
	messages: Message[];
}

/** Records before any system has run. */
export function emptyDiagnostics(): Diagnostics {
	return {
		development: [],
		waterPlan: null,
		coast: null,
		migration: null,
		utilities: [],
		economy: null,
		reliability: null,
		renewal: [],
		fuel: null,
		openings: [],
		waste: null,
		litter: null,
		commute: null,
		transit: null,
		traffic: null,
		riverQuality: null,
		groundwaterQuality: null,
	};
}

/**
 * What the records tell a player, as catalogue messages: why each zone did or did not develop,
 * who moved in or out and why, how well each network serves its load, and the month's largest
 * money flows. The page writes each in the player's language.
 */
export function explain(diagnostics: Diagnostics): Message[] {
	let messages: Message[] = [];
	for (let report of diagnostics.development) {
		let explained = explainDevelopment(report);
		if (explained !== null) messages.push(explained);
		if (report.sewer !== undefined) {
			messages.push(
				message("development.sewer-needed", {
					zone: report.zone,
					lots: report.sewer.lots,
					neighbourhood: report.sewer.neighbourhood,
				}),
			);
		}
	}
	if (diagnostics.waterPlan !== null) messages.push(...explainWaterPlan(diagnostics.waterPlan));
	if (diagnostics.migration !== null) messages.push(...explainMigration(diagnostics.migration));
	for (let report of diagnostics.utilities) messages.push(...explainUtility(report));
	messages.push(...explainCoast(diagnostics.coast, messages));
	if (diagnostics.economy !== null) messages.push(...explainEconomy(diagnostics.economy));
	if (diagnostics.reliability !== null) {
		messages.push(...explainReliability(diagnostics.reliability));
	}
	if (diagnostics.fuel != null) messages.push(...explainFuel(diagnostics.fuel));
	for (let opening of diagnostics.openings ?? []) {
		messages.push(message("finance.running-cost", { ...opening }));
	}
	if (diagnostics.waste != null) messages.push(...explainWaste(diagnostics.waste));
	let dirtiest = diagnostics.litter?.dirtiest;
	if (dirtiest != null) {
		messages.push(
			message("litter.dirty-street", {
				street: streetLabel(dirtiest),
				cause: dirtiest.cause,
				dirt: dirtiest.dirt,
			}),
		);
	}
	if (diagnostics.commute != null) messages.push(...explainCommute(diagnostics.commute));
	if (diagnostics.transit != null) messages.push(...explainTransit(diagnostics.transit));
	let worst = diagnostics.traffic?.worst;
	if (worst != null) {
		let { street, cars, capacity, minutes } = worst;
		messages.push(message("traffic.worst-stretch", { street, cars, capacity, minutes }));
	}
	for (let candidate of diagnostics.renewal) {
		messages.push(
			message("renewal.worth-it", {
				building: candidate.kind,
				cost: candidate.cost,
				saving: candidate.yearlySaving,
				days: candidate.days,
			}),
		);
	}
	return messages;
}

/** Reports that mean the city's water is short or soon will be. */
const WATER_TROUBLE: ReadonlySet<string> = new Set(["development.water-near", "utility.river"]);

/**
 * Where the sea lies, said beside a report that the water is short or soon will be, when the
 * city has no shore of its own to build an estuary plant on.
 */
function explainCoast(coast: InlandCoast | null, said: ReadonlyArray<Message>): Message[] {
	if (coast === null) return [];
	let short = said.some(
		(report) =>
			WATER_TROUBLE.has(report.id) ||
			((report.id === "utility.regional" || report.id === "utility.isolated") &&
				report.params.utility === "water"),
	);
	if (!short) return [];
	return [
		message("development.water-inland", {
			direction: coast.direction,
			distance: coast.kilometres,
		}),
	];
}

/** Share of the dry-month water supply that, once committed, warns growth will soon stop. */
export const WATER_PLAN_WARNING_SHARE = 0.8;

/**
 * A warning while developers still have water to plan on but most of it is committed, so the
 * player hears of the stall before new buildings stop; silent once they have stopped.
 */
function explainWaterPlan(plan: Load): Message[] {
	let { committed, available } = plan;
	if (available <= 0 || committed < available * WATER_PLAN_WARNING_SHARE) return [];
	if (committed >= available) return [];
	return [
		message("development.water-near", {
			committed: round(committed),
			available: round(available),
		}),
	];
}

/** A zone's day: what started, or how many lots each block holds back; null with no lots. */
function explainDevelopment(report: DevelopmentReport): Message | null {
	if (Object.keys(report.started).length > 0) {
		return message("development.started", {
			zone: report.zone,
			started: { ...report.started },
			demand: round(report.demand),
		});
	}
	let survey = report.survey;
	if (survey === null || survey.lots === 0) return null;
	let { blocked } = survey;
	return message("development.stalled", {
		zone: report.zone,
		lots: survey.lots,
		noRoad: blocked["no-road"] ?? 0,
		site: blocked.site ?? 0,
		noDemand: blocked["no-demand"] ?? 0,
		electricity: blocked.electricity ?? 0,
		water: blocked.water ?? 0,
		funds: blocked.funds ?? 0,
		open: survey.open,
		powerCommitted: round(survey.electricity.committed),
		powerAvailable: round(survey.electricity.available),
		waterCommitted: round(survey.water.committed),
		waterAvailable: round(survey.water.available),
		fundsBalance: survey.funds.balance,
		fundsCost: survey.funds.cost,
	});
}

/** The extra care from dirty air and noise from which the Why? panel names it and its sources. */
const EXPOSURE_NOTICED = 0.02;

/** The pull below which the Why? panel says that schools and care are holding arrivals back. */
const SERVICES_NOTICED = 0.95;

/**
 * How much more of the pull a city must stand to lose, once word of today's schools and care has
 * spread, before the Why? panel and the advisor warn that it is spreading.
 */
const SPREADING_NOTICED = 0.03;

/** The week's arrivals and departures, with the numbers behind each. */
function explainMigration(report: MigrationReport): Message[] {
	let { arrival, departure } = report;
	let messages: Message[] = [];
	let kept = Math.round(arrival.budget?.value ?? 0);
	let region = Math.round(arrival.referenceIncome);
	if (report.arrivals > 0) {
		messages.push(message("migration.arrived", { people: report.arrivals, kept, region }));
	} else if (arrival.cause === "region-pays-better") {
		messages.push(message("migration.no-arrivals.region-pays-better", { kept, region }));
	} else if (arrival.cause !== "chosen") {
		messages.push(message(`migration.no-arrivals.${arrival.cause}`, {}));
	}
	if (report.departures > 0 && departure.cause === "region-pays-better") {
		messages.push(
			message("migration.left.region-pays-better", {
				people: report.departures,
				lead: Math.round(departure.regionLead),
				gain: Math.round(departure.regionLead * departure.paybackMonths),
				months: departure.paybackMonths,
				movingCost: Math.round(departure.movingCost),
			}),
		);
	}
	if (report.arrivals > 0 && report.services.pull < SERVICES_NOTICED) {
		messages.push(
			message("migration.services.fewer-arrivals", {
				school: report.services.school,
				care: report.services.care,
				fewer: 1 - report.services.pull,
			}),
		);
	}
	let { settling, repute } = report.services;
	if (
		settling !== undefined &&
		repute !== undefined &&
		report.services.pull - settling > SPREADING_NOTICED &&
		Math.min(report.services.school - repute.school, report.services.care - repute.care) <
			-REPUTE_NOTICED
	) {
		messages.push(
			message("migration.services.word-spreading", {
				school: report.services.school,
				care: report.services.care,
				fewer: 1 - settling,
			}),
		);
	}
	if (report.unreached.pupils > 0) {
		let pupils = report.unreached.pupils;
		messages.push(
			report.unreached.buses
				? message("migration.services.no-school-by-bus", { pupils })
				: message("migration.services.no-school-in-reach", { pupils }),
		);
	}
	for (let shortfall of report.care ?? []) messages.push(...explainCare(shortfall));
	let exposure = report.exposure;
	if (exposure !== undefined && exposure.burden >= EXPOSURE_NOTICED) {
		messages.push(
			message("migration.services.care-exposure", {
				extra: exposure.burden,
				traffic: exposure.bySource.traffic / exposure.burden,
				industry: exposure.bySource.industry / exposure.burden,
				other: exposure.bySource.other / exposure.burden,
			}),
		);
	}
	if (report.departures > 0 && departure.cause === "services-missing") {
		messages.push(servicesDeparture(report.departures, report.services));
	}
	if (report.departures > 0 && departure.cause === "waste-uncollected") {
		messages.push(
			message("migration.left.waste-uncollected", {
				people: report.departures,
				dirty: 1 - report.services.clean,
			}),
		);
	}
	if (report.departures > 0 && departure.cause === "priced-out") {
		messages.push(
			message("migration.left.priced-out", {
				people: report.departures,
				priced: departure.pricedOut.reduce((sum, count) => sum + count, 0),
				rise: Math.max(0, departure.scarcity - 1),
			}),
		);
	}
	if (report.departures > 0 && departure.cause === "savings-exhausted") {
		messages.push(
			message("migration.left.savings-exhausted", {
				people: report.departures,
				unemployed: departure.unemployed,
				savings: Math.round(departure.savings),
				livingCost: Math.round(departure.livingCost),
			}),
		);
	}
	return messages;
}

/**
 * River intakes reach this share of the month's allowance before the river is reported, so a
 * player hears it is running short while the taps still run.
 */
export const RIVER_TIGHT_SHARE = 0.7;

/** Each component with load that is not fully served, and the regional one whenever it has load. */
function explainUtility(report: UtilityReport): Message[] {
	return [
		...explainSupply(report),
		...explainStranded(report),
		...explainRiver(report),
		...explainCapacity(report),
	];
}

/**
 * The river once intakes could take most of what it allows this month: the cause of a water
 * shortage in a dry month, or the warning that the next dry month brings one.
 */
function explainRiver(report: UtilityReport): Message[] {
	let { river } = report;
	if (river === undefined) return [];
	if (river.capacity < Math.min(river.firm, river.allowance) * RIVER_TIGHT_SHARE) return [];
	return [
		message("utility.river", {
			allowance: round(river.allowance),
			firm: round(river.firm),
			capacity: round(river.capacity),
			served: Math.round(river.served * 100) / 100,
		}),
	];
}

/** Each component whose full lines leave consumers short, naming the first full line. */
function explainCapacity(report: UtilityReport): Message[] {
	return report.components.flatMap((component) => {
		let [segment] = component.full;
		if (segment === undefined) return [];
		let shared = {
			utility: report.utility,
			segments: component.full.length,
			segment,
			served: Math.round(component.served * 100) / 100,
		};
		if (component.relay === null) return [message("utility.at-largest", shared)];
		return [message("utility.at-capacity", { ...shared, design: component.relay })];
	});
}

/** Below this share of its own output used, a network apart from the city's feeds almost nobody. */
const STRANDED_USE = 0.1;

/**
 * Each network apart from the city's whose sources could supply far more than it uses, and the
 * sources no line touches: a plant or pump built where nothing joins it to the city, which
 * otherwise runs unpowered or unheard of.
 */
function explainStranded(report: UtilityReport): Message[] {
	let stranded = report.components
		.filter(
			(component) =>
				!component.regional &&
				component.rated > 0 &&
				component.demand < component.rated * STRANDED_USE,
		)
		.map((component) =>
			message("utility.stranded", {
				utility: report.utility,
				network: component.network,
				capacity: round(component.rated),
				demand: round(component.demand),
			}),
		);
	let unjoined = report.unjoined ?? 0;
	if (unjoined === 0) return stranded;
	return [...stranded, message("utility.unjoined", { utility: report.utility, sources: unjoined })];
}

/** Each component short of supply, and the regional one with its imports. */
function explainSupply(report: UtilityReport): Message[] {
	return report.components
		.filter((component) => component.demand > 0 && (component.regional || component.served < 1))
		.map((component) => {
			let shared = {
				utility: report.utility,
				demand: round(component.demand),
				available: round(component.produced + component.importCapacity),
				served: Math.round(component.served * 100) / 100,
			};
			if (!component.regional) {
				return message("utility.isolated", { ...shared, network: component.network });
			}
			return message("utility.regional", {
				...shared,
				imported: round(component.imported),
				importCapacity: round(component.importCapacity),
			});
		});
}

/**
 * A shock that began this month, or a large move in the oil price over three months; a treasury
 * heavily spent on fuel; a subsidy holding back electric cars; and a jump in families' fuel bill.
 */
function explainFuel(report: FuelReport): Message[] {
	let messages: Message[] = [];
	if (report.shock === "supply-cut") {
		messages.push(message("fuel.oil-supply-cut", { change: report.monthChange }));
	} else if (report.shock === "glut") {
		messages.push(message("fuel.oil-glut", { change: report.monthChange }));
	} else if (report.quarterChange !== null && Math.abs(report.quarterChange) > FUEL_ALARM) {
		messages.push(message("fuel.oil-moved", { change: report.quarterChange }));
	}
	if (report.treasuryShare > TREASURY_EXPOSED) {
		messages.push(
			message("fuel.treasury-exposed", {
				share: report.treasuryShare,
				amount: report.treasuryAmount,
			}),
		);
	}
	if (report.subsidyDrag > NOTABLE_DRAG) {
		messages.push(message("fuel.subsidy-drag", { drag: report.subsidyDrag }));
	}
	if (report.householdsChange !== null && report.householdsChange >= FUEL_ALARM) {
		messages.push(
			message("fuel.households-jump", {
				change: report.householdsChange,
				amount: report.householdsAmount,
			}),
		);
	}
	return messages;
}

/** The share of household spending going to the region past which the month reports it. */
const SHOPPING_AWAY_NOTICE = 0.1;

/** The month's largest outflow and inflow, idle graduates, and spending that left for the region. */
function explainEconomy(report: EconomyReport): Message[] {
	let messages: Message[] = [];
	let [outflow] = report.outflows;
	let [inflow] = report.inflows;
	if (outflow !== undefined) messages.push(message("economy.largest-outflow", { ...outflow }));
	if (inflow !== undefined) messages.push(message("economy.largest-inflow", { ...inflow }));
	let unused = Object.values(report.wages?.unused ?? {}).reduce((sum, count) => sum + count, 0);
	let people = Math.round(unused);
	if (people > 0) messages.push(message("economy.graduates-idle", { people }));
	let shopping = report.shopping;
	if (shopping !== undefined && 1 - shopping.local > SHOPPING_AWAY_NOTICE) {
		messages.push(
			message("economy.shopping-away", { share: 1 - shopping.local, amount: shopping.away }),
		);
	}
	return messages;
}

/** The month's upkeep of public assets, then each failure and its repair bill. */
function explainReliability(report: ReliabilityReport): Message[] {
	let messages: Message[] = [
		message("reliability.month", {
			buildings: report.buildings.condition / 1000,
			roads: report.roads.condition / 1000,
			paid: report.maintenance.paid,
			needed: report.maintenance.needed,
			failures: report.failures.length,
			outOfService: report.outOfService.buildings + report.outOfService.roads,
		}),
	];
	if (report.potholes.segments > 0) {
		messages.push(
			message("reliability.potholes", {
				segments: report.potholes.segments,
				broken: report.potholes.broken,
				carDamage: report.potholes.carDamage,
			}),
		);
	}
	if (report.trucks !== undefined) {
		let { street, passes, built } = report.trucks;
		messages.push(message("reliability.truck-wear", { street, passes, built }));
	}
	if (report.works.patched + report.works.resurfaced > 0) {
		messages.push(
			message("reliability.road-works", {
				patched: report.works.patched,
				resurfaced: report.works.resurfaced,
				cost: report.works.cost,
			}),
		);
	}
	for (let failure of report.failures) {
		messages.push(
			failure.asset === "building"
				? message("reliability.plant-failed", { building: failure.kind, cost: failure.cost })
				: message("reliability.road-failed", { segment: failure.id, cost: failure.cost }),
		);
	}
	return messages;
}

/** A figure to one decimal at most, so a message carries no float noise. */
function round(value: number): number {
	return Math.round(value * 10) / 10;
}

/** What one kind of care's month tells a player: who went without, who travelled, what stands idle. */
function explainCare(care: CareShortfall): Message[] {
	let messages: Message[] = [];
	let { kind } = care;
	if (care.firstReferral) messages.push(message("migration.services.first-bed-referral", {}));
	if (care.unmet > 0)
		messages.push(message("migration.services.care-unmet", { kind, units: care.unmet }));
	if (care.referred > 0)
		messages.push(message("migration.services.care-referred", { kind, units: care.referred }));
	if (care.blocked > 0)
		messages.push(message("migration.services.care-blocked", { kind, units: care.blocked }));
	return messages;
}

/**
 * Why families left for want of services: uncollected waste when it weighs more than schools
 * and care together, else schools and care.
 */
function servicesDeparture(people: number, services: ServiceAccess): Message {
	let waste = WASTE_WEIGHT * (1 - services.clean);
	let schooling = SCHOOL_WEIGHT * (1 - services.school) + CARE_WEIGHT * (1 - services.care);
	if (waste > schooling) {
		return message("migration.left.waste-uncollected", { people, dirty: 1 - services.clean });
	}
	return message("migration.left.services-missing", {
		people,
		school: services.school,
		care: services.care,
	});
}

/** Years of room left at which the city hears a landfill or dump is filling. */
const SITE_WARNING_YEARS = 1;

/**
 * The districts unhappy with their commute, one line for those too far from work even on empty
 * roads and one for those the jams make late, each naming its worst district's minutes.
 */
export function explainCommute(report: CommuteOpinionReport): Message[] {
	let messages: Message[] = [];
	let round = (minutes: number) => Math.round(minutes * 10) / 10;
	for (let complaint of ["distance", "jams"] as const) {
		let unhappy = report.districts.filter((district) => district.complaint === complaint);
		let worst = unhappy.reduce<DistrictCommuteOpinion | undefined>(
			(found, district) => (found === undefined || district.lived > found.lived ? district : found),
			undefined,
		);
		if (worst === undefined) continue;
		let counts = {
			districts: unhappy.length,
			people: unhappy.reduce((sum, district) => sum + district.residents, 0),
			minutes: round(worst.minutes),
			expected: round(report.expectation),
		};
		messages.push(
			complaint === "distance"
				? message("commute.far", counts)
				: message("commute.jammed", { ...counts, jammed: round(worst.jammed) }),
		);
	}
	return messages;
}

/**
 * The waste service's day in sentences: districts whose waste waits, with the worst district's
 * days of waste, and each landfill or dump full or within a year of it at today's intake.
 */
function explainWaste(report: WasteReport): Message[] {
	let messages: Message[] = [];
	let worst = report.districts[0];
	if (report.backlog > 0 && worst !== undefined) {
		messages.push(
			message("waste.backlog", {
				districts: report.districts.length,
				tonnes: Math.round(report.backlog),
				days: Math.round(Math.min(worst.days, 999) * 10) / 10,
			}),
		);
	}
	for (let site of report.sites) {
		let years = site.fill >= 1 ? 0 : site.yearsLeft;
		if (years === null || years > SITE_WARNING_YEARS) continue;
		let rounded = Math.round(years * 10) / 10;
		messages.push(
			message("waste.site-filling", { building: site.type, share: site.fill, years: rounded }),
		);
	}
	return messages;
}
