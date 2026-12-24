/**
 * What the wiki works out about the people of the city, their work and what they buy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { markdownTable } from "@sdxc/wiki";

import type { BuildingType } from "~/app/services/simulation/catalog";

import { DAY, MONTH } from "~/app/services/simulation/calendar";
import { BUILDING_TYPES } from "~/app/services/simulation/catalog";
import {
	AGE_BANDS,
	FERTILITY_RATES,
	HEALTHCARE_WEIGHT,
} from "~/app/services/simulation/demography";
import {
	BASE_WHOLESALE,
	FLEET_TURNOVER_PER_MONTH,
	LITRES_PER_KM,
} from "~/app/services/simulation/fuel";
import { PROGRAMMES } from "~/app/services/simulation/higher-education";
import { MOVING_COST_SPREAD } from "~/app/services/simulation/households";
import { RETAIL_JOBS_PER_RESIDENT } from "~/app/services/simulation/indicators";
import { MARKETS } from "~/app/services/simulation/oil";
import { PENSION_WAGES } from "~/app/services/simulation/pensions";
import { QUALIFICATION_ORDER, QUALIFICATIONS } from "~/app/services/simulation/qualifications";
import { BUENOS_AIRES_DEPOSITS, RESOURCES, unitCost } from "~/app/services/simulation/resources";
import { TRACKS } from "~/app/services/simulation/schooling";
import {
	AFFORDABLE_BURDEN,
	classIncome,
	HOUSING_PRESSURE,
	SOCIAL_CLASSES,
} from "~/app/services/simulation/social-classes";
import { OWNER_COSTS, TENURE } from "~/app/services/simulation/tenure";
import {
	LEVEL_RISE_PER_MONTH,
	REGION_PAY_PER_KEPT,
	START_LEVEL,
} from "~/app/services/simulation/wage-level";
import { SUBSTITUTES, WAGE_SCALE } from "~/app/services/simulation/wages";
import { DEFAULT_CONFIG } from "~/app/services/simulation/world";

import type { Writing } from "../words";

import { nameIn } from "../words";

import type { Area } from "./area";

/** The prices every new city starts with. */
const PRICES = DEFAULT_CONFIG.prices;

/** What decides how many people move in and out of a new city. */
const MIGRATION = DEFAULT_CONFIG.migration;

/** What a job that asks for no studies pays a month where wages are those of Buenos Aires. */
const BASIC_WAGE = PRICES.wage * WAGE_SCALE;

/** The buildings that dig. */
const DIGGERS = Object.values(BUILDING_TYPES).filter(({ extracts }) => extracts !== undefined);

/** The kinds of building with posts for each qualification, in the order of the catalog. */
const ASKED_BY = Object.values(BUILDING_TYPES).reduce((asked, { category, posts = {} }) => {
	for (let id of Object.keys(posts)) {
		asked.set(id, (asked.get(id) ?? new Set<string>()).add(category));
	}
	return asked;
}, new Map<string, Set<string>>());

/** The kind of building that counts holders of a degree to open, and pays them the basic wage. */
const STAFFED_BY: Readonly<Record<string, string>> = {
	teacher: "education",
	nurse: "health",
	physician: "health",
	specialist: "health",
};

/** The children a woman has over her life at the yearly rates of each game, half of every age being women. */
function childrenPerWoman(rates: readonly [number, number]): number {
	return [AGE_BANDS[2], AGE_BANDS[3]].reduce(
		(sum, band, index) => sum + (band === undefined ? 0 : band.to - band.from) * rates[index]! * 2,
		0,
	);
}

/** The most a class spends on a home's rent with `share` of its income, its owners paying only the fees. */
function rentWithin(index: number, share: number): number {
	let { own, rent } = TENURE[index]!;
	return (classIncome(PRICES.wage, index) * share) / (rent + own * OWNER_COSTS);
}

/** How a person comes to hold a qualification: at school, in a programme, or only by moving in. */
function studied(id: string, { wiki }: Writing): string {
	let { ways } = wiki.society;
	if (id === "primary" || id === "secondary") return ways[id];
	let programme = PROGRAMMES.find(({ awards }) => awards === id);
	if (programme !== undefined) {
		return ways[programme.tier].replace("{$years}", String(programme.years));
	}
	let track = Object.values(TRACKS).find(({ awards }) => awards === id);
	let [room] = Object.keys(track?.needs ?? {});
	return room === undefined ? ways.arrivals : nameIn(ways, room);
}

/** Whether people with `id` take the posts another qualification leaves open. */
function standsIn(id: string): boolean {
	return Object.values(SUBSTITUTES).some((held) => held.includes(id));
}

/** The multiple of the basic wage a holder earns in the best post that takes them. */
function payFactor(id: string): number {
	if (STAFFED_BY[id] !== undefined || id === "primary") return 1;
	return QUALIFICATIONS[ASKED_BY.has(id) || standsIn(id) ? id : "secondary"]!.wageFactor;
}

/** Every qualification with how it is had, what it pays and the buildings that ask for it. */
function qualificationsTable(writing: Writing): string {
	let { game, locale, wiki } = writing;
	let { anyJob, columns, instead, standIn } = wiki.society;
	let list = new Intl.ListFormat(locale.tag, { type: "unit" });
	return markdownTable(
		[columns.qualification, columns.studied, columns.pays, columns.askedBy],
		QUALIFICATION_ORDER.map((id) => {
			let staffed = STAFFED_BY[id];
			let categories = staffed === undefined ? [...(ASKED_BY.get(id) ?? [])] : [staffed];
			let names = categories.map(
				(category) => wiki.categories[`building-${category}` as keyof typeof wiki.categories].title,
			);
			return [
				nameIn(game.qualifications, id),
				studied(id, writing),
				locale.money(BASIC_WAGE * payFactor(id)),
				id === "primary" ? anyJob : list.format(names) || (standsIn(id) ? standIn : instead),
			];
		}),
	);
}

/** Every social class with what its households earn and how they hold their homes. */
function classesTable({ game, locale, wiki }: Writing): string {
	let { columns } = wiki.society;
	return markdownTable(
		[columns.class, columns.income, columns.owns, columns.rents],
		SOCIAL_CLASSES.map((id, index) => [
			nameIn(game.socialClasses, id),
			locale.money(classIncome(PRICES.wage, index)),
			locale.percent(TENURE[index]!.own),
			locale.percent(TENURE[index]!.rent),
		]),
	);
}

/** The rent each social class looks for, and the one above which it gives up on the city. */
function homesTable({ game, locale, wiki }: Writing): string {
	let { columns } = wiki.society;
	return markdownTable(
		[columns.class, columns.looksFor, columns.leavesAbove],
		SOCIAL_CLASSES.map((id, index) => [
			nameIn(game.socialClasses, id),
			locale.money(rentWithin(index, AFFORDABLE_BURDEN)),
			locale.money(rentWithin(index, HOUSING_PRESSURE.full.fallback)),
		]),
	);
}

/** Each age of the city with how much of it works and how many of it die in a year. */
function agesTable({ locale, wiki }: Writing): string {
	let { columns } = wiki.society;
	let format = new Intl.NumberFormat(locale.tag, { maximumFractionDigits: 1 });
	return markdownTable(
		[columns.age, columns.works, columns.deaths],
		AGE_BANDS.map(({ label, mortality, participation }) => [
			label,
			locale.percent(participation),
			format.format(mortality * 1000),
		]),
	);
}

/** What a building's workers and upkeep cost a month where the city pays `level` of a Buenos Aires wage. */
function runningCost(
	{ capabilities, monthlyUpkeep, posts = {} }: BuildingType,
	level: number,
): number {
	let factor = Object.entries(posts).reduce(
		(sum, [id, share]) => sum + share * (QUALIFICATIONS[id]!.wageFactor - 1),
		1,
	);
	return (capabilities.jobs ?? 0) * BASIC_WAGE * level * factor + monthlyUpkeep;
}

/**
 * The deposits a building has land over, with the building and what a month of digging sells for less the
 * digging. The estuary's sand lies past the shore its berth needs, so no berth reaches it.
 */
const DIGS = BUENOS_AIRES_DEPOSITS.flatMap((deposit) => {
	let resource = RESOURCES[deposit.resource];
	let digger = DIGGERS.find(({ extracts }) => extracts?.resource === deposit.resource);
	if (resource === undefined || digger?.extracts === undefined) return [];
	if (digger.site?.coastal === true) return [];
	let cost = unitCost(resource, { ...deposit, extent: [], remaining: 0 });
	let { perDay } = digger.extracts;
	let monthly = (perDay * (resource.price * deposit.grade - cost) * MONTH) / DAY;
	return [{ digger, monthly, perDay, resource: deposit.resource }];
});

/** The deposits under the map, with the building that works each, what it earns and what it costs to run. */
function depositsTable({ game, locale, wiki }: Writing): string {
	let { columns, places } = wiki.society;
	return markdownTable(
		[
			columns.resource,
			columns.place,
			columns.building,
			columns.perDay,
			columns.earns,
			columns.costsNew,
			columns.costsGrown,
		],
		DIGS.map(({ digger, monthly, perDay, resource }) => [
			nameIn(wiki.resources, resource),
			nameIn(places, resource),
			`[[${nameIn(game.buildings, digger.id)}]]`,
			locale.integer(perDay),
			locale.money(monthly),
			locale.money(runningCost(digger, START_LEVEL)),
			locale.money(runningCost(digger, 1)),
		]),
	);
}

/** The numbers and tables of these pages. */
export const SOCIETY: Area = {
	numbers: {
		society: {
			basicWage: BASIC_WAGE,
			startingWage: BASIC_WAGE * START_LEVEL,
			commuterWage: PRICES.wage * START_LEVEL,
			pension: PRICES.wage * PENSION_WAGES,
			regionKeeps: MIGRATION.referenceIncome * (1 - (1 - START_LEVEL) * REGION_PAY_PER_KEPT),
			leadStart: (MIGRATION.movingCost * (1 - MOVING_COST_SPREAD)) / MIGRATION.paybackMonths,
			leadAll: (MIGRATION.movingCost * (1 + MOVING_COST_SPREAD)) / MIGRATION.paybackMonths,
			childrenToday: childrenPerWoman(FERTILITY_RATES.today),
			childrenHigh: childrenPerWoman(FERTILITY_RATES.high),
			shopResidents: Math.floor(
				(BUILDING_TYPES.shop?.capabilities.jobs ?? 0) / RETAIL_JOBS_PER_RESIDENT,
			),
			rents: Object.fromEntries(
				Object.values(BUILDING_TYPES).map(({ capabilities, id }) => [
					id,
					(capabilities.dwellingArea ?? 0) * PRICES.rentPerSquareMeter,
				]),
			),
			pumpPrice: BASE_WHOLESALE,
			careRatio: Math.round(HEALTHCARE_WEIGHT[6]! / HEALTHCARE_WEIGHT[3]!),
			catchUpYears: Math.round((1 - START_LEVEL) / LEVEL_RISE_PER_MONTH / 12),
			litresPer100Km: LITRES_PER_KM * 100,
			carYears: 1 / FLEET_TURNOVER_PER_MONTH / 12,
			shockYears: 1 / MARKETS.normal.shockChance / 12,
		},
	},
	tables: {
		qualifications: qualificationsTable,
		"social-classes": classesTable,
		"class-homes": homesTable,
		ages: agesTable,
		deposits: depositsTable,
	},
};
