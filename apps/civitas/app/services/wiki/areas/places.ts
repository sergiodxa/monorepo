/**
 * What the wiki works out about the buildings that private developers raise, and those for schools, health and leisure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { markdownTable } from "@sdxc/wiki";

import type { BuildingType } from "~/app/services/simulation/catalog";

import {
	CARE_CAPABILITY,
	CARE_KINDS,
	monthlyNeedByKind,
} from "~/app/services/simulation/care-kinds";
import { BUILDING_TYPES } from "~/app/services/simulation/catalog";
import { ageBandsFor, MIGRANT_PROFILE, students } from "~/app/services/simulation/demography";
import { PROGRAMMES } from "~/app/services/simulation/higher-education";
import { RETAIL_JOBS_PER_RESIDENT } from "~/app/services/simulation/indicators";
import { CAMPUS_TILES } from "~/app/services/simulation/providers";
import { RECRUITED_PER_MONTH } from "~/app/services/simulation/recruitment";
import { BUENOS_AIRES_DEPOSITS, RESOURCES, unitCost } from "~/app/services/simulation/resources";
import { PARK_BANK_TILES } from "~/app/services/simulation/river-quality";
import { TRACK_CHOICE } from "~/app/services/simulation/school-roll";
import { TRACKS } from "~/app/services/simulation/schooling";
import {
	PUPILS_PER_ROOM,
	SCHOOL_TRAVEL_MINUTES,
	TEACHING_SHARE,
} from "~/app/services/simulation/systems/education";
import {
	CARE_DEPENDENCIES,
	CLINIC_TRAVEL_MINUTES,
	CLINICAL_SHARE,
	REFERRAL_FATALITY,
	REFERRAL_RESIDENTS,
	UNTREATED_URGENT_FATALITY,
} from "~/app/services/simulation/systems/healthcare";
import {
	BEDS_PER_RESIDENT,
	DRAIN_SHARE,
	HIGHER_TRAVEL_MINUTES,
	INSTITUTE_FUNDED_FROM,
	REGIONAL_FILL,
	REGIONAL_SUPERVISION,
	RESIDENTS_PER_SPECIALIST,
	RETURN_SHARE,
	SPECIALIST_POST_SHARE,
	STUDENTS_PER_PHYSICIAN,
	UNIVERSITY_FUNDED_FROM,
} from "~/app/services/simulation/systems/higher-education";

import type { Writing } from "../words";

import { buildingLink } from "../buildings";
import { nameIn } from "../words";

import type { Area } from "./area";

/** The side of a tile, in meters. */
const TILE_METERS = 10;

/** The days a month of extraction counts. */
const DAYS_A_MONTH = 30;

/** What the people of a young city need of each kind of care in a month, for each resident. */
const CARE_NEED = monthlyNeedByKind(MIGRANT_PROFILE, ageBandsFor("today")).need;

/** A count with two figures that matter, for what a city's own ages move. */
function rounded(value: number): number {
	return Number(value.toPrecision(2));
}

/** The residents whose shopping keeps every shop and office post of this type busy. */
function shoppersOf({ capabilities }: BuildingType): number {
	return rounded((capabilities.jobs ?? 0) / RETAIL_JOBS_PER_RESIDENT);
}

/** What an extractor earns in a month with power every day, after the cost of taking the material out. */
function monthlySales({ extracts }: BuildingType): number {
	let deposit = BUENOS_AIRES_DEPOSITS.find(({ resource }) => resource === extracts?.resource);
	let resource = extracts && RESOURCES[extracts.resource];
	if (!extracts || !resource || !deposit) return 0;
	let margin =
		resource.price * deposit.grade - unitCost(resource, { ...deposit, extent: [], remaining: 1 });
	return Math.round(margin * extracts.perDay * DAYS_A_MONTH);
}

/** A whole number as the language writes it. */
function plain(value: number, { locale }: Writing): string {
	return new Intl.NumberFormat(locale.tag).format(value);
}

/** The specialties of the last three years of school, the rooms they need and what they award. */
function tracksTable(writing: Writing): string {
	let { game, locale, wiki } = writing;
	let { columns, rooms, tracks } = wiki.places;
	let rows = Object.values(TRACKS).map(({ awards, id, needs }) => [
		nameIn(tracks, id),
		locale.percent(TRACK_CHOICE[id] ?? 0),
		Object.keys(needs)
			.map((room) => nameIn(rooms, room))
			.join(", ") || "–",
		nameIn(game.qualifications, awards),
	]);
	return markdownTable([columns.track, columns.chosenBy, columns.room, columns.diploma], rows);
}

/** The specialties a degree admits, or the few it leaves out when that says it shorter. */
function admittedTracks(admits: ReadonlyArray<string>, { wiki }: Writing): string {
	let { allBut, anySpecialty, tracks } = wiki.places;
	let named = (admitted: boolean) =>
		Object.values(TRACKS)
			.filter(({ awards }) => admits.includes(awards) === admitted)
			.map(({ id }) => nameIn(tracks, id));
	let [admitted, left] = [named(true), named(false)];
	if (left.length === 0) return anySpecialty;
	if (left.length < admitted.length) return allBut.replace("{$tracks}", left.join(", "));
	return admitted.join(", ");
}

/** Every degree, where it is taught, for how long and from which specialties of secondary school. */
function programmesTable(writing: Writing): string {
	let { game, wiki } = writing;
	let { columns } = wiki.places;
	let rows = PROGRAMMES.filter(({ tier }) => tier !== "residency").map(
		({ admits, awards, id, years }) => [
			nameIn(game.qualifications, awards),
			Object.values(BUILDING_TYPES)
				.filter(({ teaches }) => teaches?.includes(id))
				.map((type) => buildingLink(type.id, writing))
				.join(", "),
			String(years),
			admittedTracks(admits, writing),
		],
	);
	return markdownTable([columns.degree, columns.taughtAt, columns.years, columns.admits], rows);
}

/** Every health building, the residents one is enough for, and what has to work in the same hospital. */
function careTable(writing: Writing): string {
	let { columns } = writing.wiki.places;
	let types = Object.values(BUILDING_TYPES);
	let rows = CARE_KINDS.flatMap((kind) => {
		let capability = CARE_CAPABILITY[kind];
		let beside = CARE_DEPENDENCIES[kind].flatMap((needed) =>
			types.filter(({ capabilities }) => capabilities[CARE_CAPABILITY[needed]]),
		);
		return types.flatMap(({ capabilities, id }) => {
			let units = Number(capabilities[capability] ?? 0);
			if (units === 0) return [];
			return [
				[
					buildingLink(id, writing),
					plain(rounded(units / CARE_NEED[kind]), writing),
					beside.map((type) => buildingLink(type.id, writing)).join(", ") || "–",
				],
			];
		});
	});
	return markdownTable([columns.building, columns.enoughFor, columns.sameHospital], rows);
}

/** The numbers and tables of these pages. */
export const PLACES: Area = {
	numbers: {
		places: {
			SCHOOL_TRAVEL_MINUTES,
			TEACHING_SHARE,
			PUPILS_PER_ROOM,
			HIGHER_TRAVEL_MINUTES,
			INSTITUTE_FUNDED_FROM,
			UNIVERSITY_FUNDED_FROM,
			RETURN_SHARE,
			DRAIN_SHARE,
			REGIONAL_FILL,
			STUDENTS_PER_PHYSICIAN,
			BEDS_PER_RESIDENT,
			RESIDENTS_PER_SPECIALIST,
			REGIONAL_SUPERVISION,
			SPECIALIST_POST_SHARE,
			CLINICAL_SHARE,
			CLINIC_TRAVEL_MINUTES,
			REFERRAL_RESIDENTS,
			REFERRAL_FATALITY,
			UNTREATED_URGENT_FATALITY,
			shoppers: Object.fromEntries(
				Object.values(BUILDING_TYPES)
					.filter(({ category }) => category === "commercial" || category === "mixed")
					.map((type) => [type.id, shoppersOf(type)]),
			),
			sales: Object.fromEntries(
				Object.values(BUILDING_TYPES)
					.filter(({ extracts }) => extracts)
					.map((type) => [type.id, monthlySales(type)]),
			),
			campusMeters: CAMPUS_TILES * TILE_METERS,
			riverbankMeters: PARK_BANK_TILES * TILE_METERS,
			recruited: Math.round(RECRUITED_PER_MONTH * 100) / 100,
			schoolResidents: rounded(
				(BUILDING_TYPES.school?.capabilities.education ?? 0) / students(MIGRANT_PROFILE),
			),
		},
	},
	tables: {
		"places.tracks": tracksTable,
		"places.programmes": programmesTable,
		"places.care": careTable,
	},
};
