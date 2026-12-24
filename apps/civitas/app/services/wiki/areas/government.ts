/**
 * What the wiki works out about the governments, the laws they pass and the money they handle: the seats a
 * vote needs, what a shared tax leaves each government, and the tables that compare governments and blocs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { markdownTable } from "@sdxc/wiki";

import type { ScenarioGovernment } from "~/app/services/simulation/scenario";
import type { TaxKind } from "~/app/services/simulation/types";

import { LAND_TERM_PREMIUM } from "~/app/services/simulation/agreements";
import { DAY, MONTH, YEAR } from "~/app/services/simulation/calendar";
import { PRIVATELY_INSURED_SHARE } from "~/app/services/simulation/care-billing";
import { MAX_SPREAD, TERM_LIMITS } from "~/app/services/simulation/debt";
import {
	DEMAND_GRACE_MINUTES,
	FIXED_MINUTES,
	NEGLECT_SHARE,
} from "~/app/services/simulation/demands";
import { foundChamber, projectElection } from "~/app/services/simulation/elections";
import { FLEET_TURNOVER_PER_MONTH } from "~/app/services/simulation/fuel";
import { RATE_STEP } from "~/app/services/simulation/governance";
import { BIN_LIFE_MONTHS } from "~/app/services/simulation/litter";
import {
	RIVER_APPROVAL,
	STREETS_MAX_SHARE,
	STREETS_SMALL_SHARE,
	VETO_PENALTY,
} from "~/app/services/simulation/opinion";
import {
	COOLDOWN_MINUTES,
	NOTICE_MINUTES,
	OVERRIDE_MAJORITY,
} from "~/app/services/simulation/opposition";
import { POLICIES } from "~/app/services/simulation/policies";
import { ARGENTINA, COPARTICIPACION } from "~/app/services/simulation/scenario";
import { SCORE_EDGES } from "~/app/services/simulation/school-roll";
import { bandShares, passingShare } from "~/app/services/simulation/schooling";
import { SOCIAL_CLASSES } from "~/app/services/simulation/social-classes";
import {
	SCHOOL_DAYS_PER_MONTH,
	SCHOOL_TRAVEL_MINUTES,
} from "~/app/services/simulation/systems/education";
import { FORGONE_PER_CHARGE } from "~/app/services/simulation/systems/healthcare";
import {
	MAINTENANCE_RATE,
	PATCH_SHARE,
	RESURFACE_SHARE,
	ROAD_YEARS_TO_POTHOLES,
	UNMAINTAINED_WEAR,
} from "~/app/services/simulation/systems/reliability";
import {
	CLASS_BAND,
	DEFAULT_PROPERTY_RATES,
	isPropertyBand,
	PROPERTY_BANDS,
} from "~/app/services/simulation/taxes";
import { NETWORKS } from "~/app/services/simulation/utility-networks";

import type { Writing } from "../words";

import { capitalized, nameIn } from "../words";

import type { Area } from "./area";

/** The council the scenario describes. */
const SCENARIO_COUNCIL = ARGENTINA.chambers![0]!;

/** How often its seats go to a vote. */
const CALENDAR = SCENARIO_COUNCIL.elections!;

/** The council of the city as a new game seats it. */
const COUNCIL = foundChamber(SCENARIO_COUNCIL, CALENDAR.firstYear, 0);

/** The seats of all its blocs. */
const SEATS = COUNCIL.blocs.reduce((sum, { seats }) => sum + seats, 0);

/** The bloc of an id, as a new game seats it. */
function blocOf(id: string) {
	return COUNCIL.blocs.find((bloc) => bloc.id === id)!;
}

/** The blocs a new game seats. */
const GOVERNING = blocOf("governing");
const MODERATE = blocOf("moderate-opposition");
const HARD = blocOf("hard-opposition");

/** The votes that override a veto. */
const OVERRIDE = Math.ceil(SEATS * OVERRIDE_MAJORITY);

/** The government of an id in the scenario. */
function governmentOf(id: string): ScenarioGovernment {
	return ARGENTINA.governments.find((government) => government.id === id)!;
}

/** The share of the income tax collected in the city that reaches `to`, straight or through a pool. */
function sharedWith(to: string): number {
	let { primary, secondary = [] } = COPARTICIPACION;
	let straight = primary.find((share) => share.to === to)?.share ?? 0;
	return secondary
		.filter((share) => share.to === to)
		.reduce(
			(sum, { coefficient, from }) =>
				sum + coefficient * (primary.find((pool) => pool.to === from)?.share ?? 0),
			straight,
		);
}

/** The wages, in currency units, an example of the sharing follows to the city. */
const SAMPLE_WAGES = 1_000_000;

/** A share as the points of a hundred a text counts in: 0.03 is 3. */
function points(share: number): number {
	return share * 100;
}

/** The share of care that goes without, when public care charges `share` of its price. */
function forgone(share: number): number {
	return (1 - PRIVATELY_INSURED_SHARE) * FORGONE_PER_CHARGE * share;
}

/** The share of pupils, to the hundredth, whose exams reach `pass` in schools that give `instruction` of what a year asks. */
function reaching(pass: number, instruction: number): number {
	let share = passingShare(bandShares(SCORE_EDGES, instruction), SCORE_EDGES, pass);
	return Math.round(share * 100) / 100;
}

/** What a metre of the line a new street lays costs, by network. */
function lineCost(network: string): number {
	return NETWORKS.find(({ id }) => id === network)?.designs[0]?.costPerMeter ?? 0;
}

/** The approvals the table of elections compares. */
const APPROVALS: readonly number[] = [0.2, 0.35, 0.5, 0.65, 0.8];

/** Each bloc's seats, and from which approval it votes for the bills of the city's government. */
function blocsTable({ game, locale, wiki }: Writing): string {
	let { always, columns } = wiki.government;
	return markdownTable(
		[columns.bloc, columns.seats, columns.backs],
		COUNCIL.blocs.map(({ id, seats, supportThreshold }) => [
			nameIn(game.bills.blocs, id),
			locale.integer(seats),
			id === COUNCIL.executive ? always : locale.rate(supportThreshold),
		]),
	);
}

/** The seats each bloc would win of those up for election, by the approval of the city's government. */
function electionsTable({ game, locale, wiki }: Writing): string {
	return markdownTable(
		[
			wiki.government.columns.approval,
			...COUNCIL.blocs.map(({ id }) => nameIn(game.bills.blocs, id)),
		],
		APPROVALS.map((approval) => [
			locale.rate(approval),
			...projectElection(COUNCIL, COUNCIL.elections!, approval).blocs.map(({ won }) =>
				locale.integer(won),
			),
		]),
	);
}

/** Who pays each band of the property tax, and the rate a city starts with. */
function bandsTable({ game, locale, wiki }: Writing): string {
	let { columns } = wiki.government;
	return markdownTable(
		[columns.band, columns.pays, columns.starts],
		PROPERTY_BANDS.map((band) => [
			nameIn(game.bills.taxes, band),
			SOCIAL_CLASSES.filter((_, index) => CLASS_BAND[index] === band)
				.map((id) => nameIn(game.socialClasses, id))
				.join("; "),
			locale.rate(DEFAULT_PROPERTY_RATES[band]),
		]),
	);
}

/** The taxes a government collects: each with its rate, the bands of the property tax as one. */
function taxesOf(
	{ levies, taxRates }: ScenarioGovernment,
	{ game, locale, wiki }: Writing,
): string {
	let names = levies
		.filter((tax: TaxKind) => !isPropertyBand(tax))
		.map((tax) => `${nameIn(game.bills.taxes, tax)} (${locale.rate(taxRates[tax])})`);
	if (levies.some((tax) => isPropertyBand(tax))) names.push(wiki.government.property);
	return names.join("; ") || wiki.government.none;
}

/** The governments of the scenario: where each governs, what it collects and what it decides. */
function governmentsTable(writing: Writing): string {
	let { game, wiki } = writing;
	let { columns } = wiki.government;
	return markdownTable(
		[columns.government, columns.taxes, columns.decides],
		ARGENTINA.governments.map((government) => [
			`**${government.name}**`,
			taxesOf(government, writing),
			capitalized(government.powers.map((power) => nameIn(game.engine.powers, power)).join(", ")),
		]),
	);
}

/** The towns around the city, nearest first, with their residents and how far they are. */
function neighboursTable({ locale, wiki }: Writing): string {
	let { columns } = wiki.government;
	let names = new Map(ARGENTINA.territories.map(({ id, name }) => [id, name]));
	let towns = ARGENTINA.aggregates.map(({ population, position, territory }) => ({
		name: names.get(territory) ?? territory,
		population,
		distance: Math.hypot(position.x, position.y),
	}));
	return markdownTable(
		[columns.town, columns.people, columns.distance],
		towns
			.sort((a, b) => a.distance - b.distance)
			.map(({ distance, name, population }) => [
				name,
				locale.integer(population),
				locale.integer(Math.round(distance)),
			]),
	);
}

/** The numbers and tables of these pages. */
export const GOVERNMENT: Area = {
	numbers: {
		government: {
			council: {
				seats: SEATS,
				governing: GOVERNING.seats,
				moderate: MODERATE.seats,
				hard: HARD.seats,
				opposition: MODERATE.seats + HARD.seats,
				withModerate: GOVERNING.seats + MODERATE.seats,
				moderateFrom: MODERATE.supportThreshold,
				hardFrom: HARD.supportThreshold,
				majority: Math.floor(SEATS / 2) + 1,
				override: OVERRIDE,
				vetoHolds: SEATS - OVERRIDE,
				governingRenewed: CALENDAR.classes[0]?.governing ?? 0,
				renewed: SEATS / CALENDAR.classes.length,
				everyYears: CALENDAR.everyYears,
				termYears: CALENDAR.everyYears * CALENDAR.classes.length,
			},
			points: {
				landTerm: points(LAND_TERM_PREMIUM),
				maxSpread: points(MAX_SPREAD),
				rateStep: points(RATE_STEP),
				river: points(RIVER_APPROVAL),
				riverGood: points(RIVER_APPROVAL) / 2,
				streetsFrom: points(STREETS_SMALL_SHARE) / 2,
				streetsTo: points(STREETS_MAX_SHARE) / 2,
				veto: points(VETO_PENALTY),
			},
			opposition: {
				noticeDays: NOTICE_MINUTES / DAY,
				cooldownMonths: COOLDOWN_MINUTES / MONTH,
				graceMonths: DEMAND_GRACE_MINUTES / MONTH,
				fixedMonths: (FIXED_MINUTES / YEAR) * 12,
				neglectBelow: 1 - NEGLECT_SHARE,
			},
			taxes: {
				nationIncome: governmentOf("g-ar").taxRates.income,
				provinceBusiness: governmentOf("g-ar-ba").taxRates.business,
				cityBusiness: governmentOf("g-ar-caba").taxRates.business,
				cityIncome: governmentOf("g-ar-caba").taxRates.income,
			},
			sharing: {
				city: sharedWith("g-ar-caba"),
				province: sharedWith("g-ar-ba"),
				nation: 1 - sharedWith("g-ar-caba") - sharedWith("g-ar-ba"),
				wages: SAMPLE_WAGES,
				taken: SAMPLE_WAGES * governmentOf("g-ar").taxRates.income,
				received: SAMPLE_WAGES * governmentOf("g-ar").taxRates.income * sharedWith("g-ar-caba"),
			},
			neighbours: {
				people: ARGENTINA.aggregates.reduce((sum, { population }) => sum + population, 0),
			},
			loans: {
				shortestYears: TERM_LIMITS.min / 12,
				longestYears: TERM_LIMITS.max / 12,
			},
			upkeep: {
				yearly: MAINTENANCE_RATE,
				patch: PATCH_SHARE,
				resurface: RESURFACE_SHARE,
				potholeYears: ROAD_YEARS_TO_POTHOLES,
				unpaidWear: UNMAINTAINED_WEAR,
			},
			school: {
				days: SCHOOL_DAYS_PER_MONTH,
				minutes: SCHOOL_TRAVEL_MINUTES,
				reachStrict: reaching(70, 1),
				reachAverage: reaching(60, 1),
				reachStrictHalfTaught: reaching(70, 0.5),
			},
			streets: {
				electricity: lineCost("electricity"),
				water: lineCost("water"),
				sewer: lineCost("sewer"),
			},
			years: { bin: BIN_LIFE_MONTHS / 12, car: Math.round(1 / FLEET_TURNOVER_PER_MONTH / 12) },
			care: {
				uninsured: 1 - PRIVATELY_INSURED_SHARE,
				forgoneByCopay: forgone(
					POLICIES["health-charges/copay"]?.parameters?.copayShare?.default ?? 0,
				),
				forgoneByFullFee: forgone(1),
			},
		},
	},
	tables: {
		"government.bands": bandsTable,
		"government.blocs": blocsTable,
		"government.elections": electionsTable,
		"government.governments": governmentsTable,
		"government.neighbours": neighboursTable,
	},
};
