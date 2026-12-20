/**
 * Why the city is the way it is: each system's latest structured record of what it measured and
 * decided, and short sentences built from them. Records observe the simulation and are rebuilt as
 * systems run, so a restored world reports again from its first ticks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ZoneName } from "./catalog";
import type { HouseholdBudget } from "./households";
import type { Message } from "./messages";

import { message } from "./messages";
import { toUnits } from "./money";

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
}

/** What held the week's arrivals back, or `chosen` when movers prefer the city. */
export type ArrivalCause = "chosen" | "no-vacant-dwelling" | "no-open-job" | "region-pays-better";

/** What made households leave this week; null when nobody had a reason. */
export type DepartureCause = "region-pays-better" | "savings-exhausted" | null;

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
	};
}

/** One connected network component of a utility. */
export interface ComponentReport {
	network: number;
	/** Whether the regional highway enters it, so it can import. */
	regional: boolean;
	produced: number;
	imported: number;
	importCapacity: number;
	demand: number;
	/** Share of the component's demand that is met. */
	served: number;
}

/** A utility's components, in kW for electricity and m³ a day for water. */
export interface UtilityReport {
	utility: "electricity" | "water";
	components: ComponentReport[];
}

/** One line of the month's books, as a positive amount in whole centavos. */
export interface Flow {
	account: "treasury" | "households" | "businesses";
	reason: string;
	amount: number;
}

/** The month's largest movements of the city's own accounts. */
export interface EconomyReport {
	inflows: Flow[];
	outflows: Flow[];
}

/** Every system's latest record; a system that has not run yet holds its empty value. */
export interface Diagnostics {
	development: DevelopmentReport[];
	migration: MigrationReport | null;
	utilities: UtilityReport[];
	economy: EconomyReport | null;
}

/** The records and what they say, for a reader. */
export interface DiagnosticsSummary extends Diagnostics {
	sentences: string[];
}

/** Records before any system has run. */
export function emptyDiagnostics(): Diagnostics {
	return { development: [], migration: null, utilities: [], economy: null };
}

/** What each market builds, as a sentence names it. */
const MARKET_NOUNS: Record<DevelopmentReport["zone"], string> = {
	none: "nothing",
	residential: "housing",
	commercial: "shops",
	industrial: "industry",
	mixed: "mixed use",
};

/** How each lot block reads in a sentence, given the survey's figures. */
const LOT_BLOCKS: Record<LotBlock, (survey: LotSurvey) => string> = {
	"no-road": () => "without a road to the region",
	site: () => "too steep or badly placed for the building",
	"no-demand": () => "waiting for demand",
	electricity: ({ electricity }) =>
		`blocked by electricity (${round(electricity.committed)}/${round(electricity.available)} kW)`,
	water: ({ water }) =>
		`blocked by water (${round(water.committed)}/${round(water.available)} m³ a day)`,
	funds: ({ funds }) =>
		`waiting for developer funds (${centavos(funds.balance)} of ${centavos(funds.cost)})`,
};

/** Why newcomers stayed away, as a sentence ends. */
const ARRIVAL_CAUSES: Record<Exclude<ArrivalCause, "chosen">, string> = {
	"no-vacant-dwelling": "no dwelling is vacant",
	"no-open-job": "no job is open, in the city or within commuting reach",
	"region-pays-better": "households keep more in the region",
};

/**
 * Short sentences a player reads: why each zone did or did not develop, who moved in or out and
 * why, how well each network serves its load, and the month's largest money flows.
 */
export function describe(diagnostics: Diagnostics): string[] {
	let sentences: string[] = [];
	for (let report of diagnostics.development) {
		let sentence = describeDevelopment(report);
		if (sentence !== null) sentences.push(sentence);
	}
	if (diagnostics.migration !== null) sentences.push(...describeMigration(diagnostics.migration));
	for (let report of diagnostics.utilities) sentences.push(...describeUtility(report));
	if (diagnostics.economy !== null) sentences.push(...describeEconomy(diagnostics.economy));
	return sentences;
}

/** A zone's day: what started, or why its lots stay empty; null for a zone with no lots. */
function describeDevelopment(report: DevelopmentReport): string | null {
	let noun = MARKET_NOUNS[report.zone];
	let started = Object.entries(report.started);
	if (started.length > 0) {
		let list = started.map(([type, count]) => `${count} ${type}`).join(", ");
		return `Started ${list} for ${noun} demand of ${round(report.demand)}.`;
	}
	let survey = report.survey;
	if (survey === null || survey.lots === 0) return null;
	let reasons = (Object.entries(survey.blocked) as Array<[LotBlock, number]>)
		.filter(([, count]) => count > 0)
		.map(([block, count]) => `${count} ${LOT_BLOCKS[block](survey)}`);
	if (survey.open > 0) reasons.push(`${survey.open} open`);
	return `No ${noun} started: ${survey.lots} zoned lots, ${reasons.join(", ")}.`;
}

/** The week's arrivals and departures with the numbers behind them. */
function describeMigration(report: MigrationReport): string[] {
	let { arrival, departure } = report;
	let sentences: string[] = [];
	let kept = arrival.budget === null ? null : units(arrival.budget.value);
	let region = units(arrival.referenceIncome);
	if (report.arrivals > 0) {
		sentences.push(
			`${report.arrivals} people arrived: a newcomer household keeps ${kept} a month against ${region} in the region.`,
		);
	} else if (arrival.cause !== "chosen") {
		let detail = arrival.cause === "region-pays-better" ? ` (${kept} against ${region})` : "";
		sentences.push(`No arrivals: ${ARRIVAL_CAUSES[arrival.cause]}${detail}.`);
	}
	if (report.departures > 0 && departure.cause === "region-pays-better") {
		let gain = units(departure.regionLead * departure.paybackMonths);
		sentences.push(
			`${report.departures} people left: the region pays ${units(departure.regionLead)} more a month, ${gain} over ${departure.paybackMonths} months against ${units(departure.movingCost)} to move.`,
		);
	}
	if (report.departures > 0 && departure.cause === "savings-exhausted") {
		sentences.push(
			`${report.departures} people left: ${departure.unemployed} unemployed, with ${units(departure.savings)} saved per household against ${units(departure.livingCost)} a month to live.`,
		);
	}
	return sentences;
}

/** Each component with load that is not fully served, or the regional one's state. */
function describeUtility(report: UtilityReport): string[] {
	let unit = report.utility === "electricity" ? "kW" : "m³ a day";
	let name = report.utility === "electricity" ? "Electricity" : "Water";
	return report.components
		.filter((component) => component.demand > 0 && (component.regional || component.served < 1))
		.map((component) => {
			let supplied = component.produced + component.importCapacity;
			let where = component.regional ? "" : ` on isolated network ${component.network}`;
			let cap = component.regional
				? `, imports ${round(component.imported)} of ${round(component.importCapacity)} ${unit}`
				: "";
			return `${name}${where}: ${round(component.demand)} ${unit} demanded, ${round(supplied)} available, ${Math.round(component.served * 100)}% served${cap}.`;
		});
}

/** The month's largest outflow and inflow. */
function describeEconomy(report: EconomyReport): string[] {
	let sentences: string[] = [];
	let [outflow] = report.outflows;
	let [inflow] = report.inflows;
	if (outflow !== undefined) {
		sentences.push(
			`Largest outflow: ${outflow.account} paid ${centavos(outflow.amount)} in ${outflow.reason}.`,
		);
	}
	if (inflow !== undefined) {
		sentences.push(
			`Largest inflow: ${inflow.account} received ${centavos(inflow.amount)} in ${inflow.reason}.`,
		);
	}
	return sentences;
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
	}
	if (diagnostics.migration !== null) messages.push(...explainMigration(diagnostics.migration));
	for (let report of diagnostics.utilities) messages.push(...explainUtility(report));
	if (diagnostics.economy !== null) messages.push(...explainEconomy(diagnostics.economy));
	return messages;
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

/** Each component with load that is not fully served, and the regional one whenever it has load. */
function explainUtility(report: UtilityReport): Message[] {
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

/** The month's largest outflow and inflow. */
function explainEconomy(report: EconomyReport): Message[] {
	let messages: Message[] = [];
	let [outflow] = report.outflows;
	let [inflow] = report.inflows;
	if (outflow !== undefined) messages.push(message("economy.largest-outflow", { ...outflow }));
	if (inflow !== undefined) messages.push(message("economy.largest-inflow", { ...inflow }));
	return messages;
}

/** Whole centavos as whole currency units with thousands separators. */
function centavos(amount: number): string {
	return units(toUnits(amount));
}

/** Currency units as a whole amount with thousands separators. */
function units(amount: number): string {
	return Math.round(amount).toLocaleString("en-US");
}

/** A figure to one decimal at most, so sentences stay short. */
function round(value: number): number {
	return Math.round(value * 10) / 10;
}
