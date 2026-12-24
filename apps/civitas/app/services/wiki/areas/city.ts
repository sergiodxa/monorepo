/**
 * What the wiki works out about the land, what is built on it, the streets and the weather: the tables that
 * compare what a player chooses between, and the numbers the engine keeps where a text can't reach them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { markdownTable } from "@sdxc/wiki";

import type { SoilClass } from "~/app/services/simulation/soil";

import { BUILDING_TYPES, DENSITIES, ZONE } from "~/app/services/simulation/catalog";
import { BUENOS_AIRES_CLIMATE } from "~/app/services/simulation/climate";
import {
	AIR_CELL_TILES,
	AIR_KERNEL_RADIUS,
	NOISE_RADIUS,
	pointSourceLevel,
} from "~/app/services/simulation/environment";
import { NOISE_THRESHOLD_DB } from "~/app/services/simulation/exposure-care";
import { HAULAGE_FACTOR } from "~/app/services/simulation/ground-shaping";
import { BUENOS_AIRES_HAZARDS } from "~/app/services/simulation/hazards";
import { LAND_VALUE_EFFECTS } from "~/app/services/simulation/land-value";
import { START_AREA_TILES } from "~/app/services/simulation/limits";
import { NEIGHBOURHOOD_BLOCK_TILES } from "~/app/services/simulation/neighbourhoods";
import { FULL_CONDITION } from "~/app/services/simulation/reliability";
import { ROAD_DESIGNS } from "~/app/services/simulation/roads";
import {
	carryingLimit,
	foundationSurcharge,
	LOWLAND_TOP,
	SOIL_CLASSES,
	WETLAND_TOP,
} from "~/app/services/simulation/soil";
import {
	DAILY_DEMAND_SHARE,
	VALUATION_FULL,
	VALUATION_START,
} from "~/app/services/simulation/systems/development";
import {
	DAMAGE_PER_METRE,
	DOWNTIME_DAYS_PER_METRE,
	STREET_DRAINAGE,
} from "~/app/services/simulation/systems/hazards";
import {
	MAINTENANCE_RATE,
	PATCH_SHARE,
	REPAIR_DAYS,
	REPAIR_RESTORES,
	REPAIR_SHARE,
	RESURFACE_SHARE,
	ROAD_REPAIR_DAYS,
	ROAD_YEARS_TO_POTHOLES,
	UNMAINTAINED_WEAR,
} from "~/app/services/simulation/systems/reliability";
import { DEFAULT_CONFIG } from "~/app/services/simulation/world";

import type { Writing } from "../words";

import { nameIn } from "../words";

import type { Area } from "./area";

/** Metres in the kilometre a road is priced by, since a price per metre hides what a road adds up to. */
const KILOMETRE = 1_000;

/** Degrees between two of the eight winds a compass names. */
const WIND_STEP = 45;

/** Kilograms of fine dust and nitrogen oxides a day under which a building is no reason to build elsewhere. */
const NOTICEABLE_EMISSIONS = 1;

/** Sound power, in dB(A), from which a building is heard past its own block. */
const LOUD_BUILDING = 100;

/** The soils in the order the engine numbers them. */
const SOILS: readonly SoilClass[] = Object.values(SOIL_CLASSES);

/** A building of the catalog as a link to its page. */
function linkTo(id: string, { game }: Writing): string {
	return `[[${nameIn(game.buildings, id)}]]`;
}

/** The height each density allows, the zones that take it and the rent a developer looks for first. */
function densitiesTable({ game, locale, wiki }: Writing): string {
	let { city } = wiki;
	let zoneNames = new Map(Object.entries(ZONE).map(([name, code]) => [code, name]));
	return markdownTable(
		[city.densities.tier, city.densities.height, city.densities.zones, city.densities.rent],
		DENSITIES.map(({ id, maxFloors, minLocationRent, zones }) => [
			`**${nameIn(game.density.tiers, id)}**`,
			maxFloors === null
				? game.density.unlimited
				: locale.t("density.floors", { floors: maxFloors }),
			zones.map((zone) => nameIn(game.zoneNames, zoneNames.get(zone) ?? "")).join(", "),
			minLocationRent === 0
				? city.noRent
				: city.rent.replace("{$rent}", locale.money(minLocationRent)),
		]),
	);
}

/** Where each soil lies, by the heights the map lays it at. */
function soilsTable({ locale, wiki }: Writing): string {
	let { city } = wiki;
	return markdownTable(
		[city.soils.soil, city.soils.where],
		SOILS.map(({ id }) => {
			let { name, where } = city.soil[id as keyof typeof city.soil];
			let place = where
				.replace("{$lowland}", locale.integer(LOWLAND_TOP))
				.replace("{$wetland}", locale.integer(WETLAND_TOP));
			return [`**${name}**`, place];
		}),
	);
}

/** What the deep foundations of each heavy building cost on each soil, from the lightest to the heaviest. */
function foundationsTable(writing: Writing): string {
	let { locale, wiki } = writing;
	let { city } = wiki;
	let softest = Math.min(...SOILS.map(({ bearingCapacity }) => bearingCapacity));
	let heavy = Object.values(BUILDING_TYPES)
		.map((type) => ({ ...type, load: type.site?.load ?? 0 }))
		.filter(({ load }) => load > softest)
		.sort((a, b) => a.load - b.load);
	return markdownTable(
		[
			city.foundations.building,
			...SOILS.map(({ id }) => city.soil[id as keyof typeof city.soil].name),
		],
		heavy.map(({ height, id, load, width }) => [
			linkTo(id, writing),
			...SOILS.map(({ code }) => {
				if (load > carryingLimit([code])) return city.refused;
				let area = width * height * DEFAULT_CONFIG.tileSizeMeters ** 2;
				let price = foundationSurcharge(load, [code], area);
				return price === 0 ? city.free : locale.money(price);
			}),
		]),
	);
}

/** What each road carries, how fast and for how much. */
function roadsTable({ game, locale, wiki }: Writing): string {
	let { city } = wiki;
	return markdownTable(
		[city.roads.road, city.roads.lanes, city.roads.speed, city.roads.capacity, city.roads.cost],
		Object.values(ROAD_DESIGNS).map((design) => [
			`**${nameIn(game.roadDesigns, design.id)}**`,
			locale.integer(design.lanesPerDirection),
			city.kmh.replace("{$speed}", locale.integer(design.speedKmh)),
			locale.integer(design.lanesPerDirection * design.capacityPerLane),
			locale.money(design.costPerMeter * KILOMETRE),
		]),
	);
}

/** How much each neighbour moves the value of a place for homes, shops and industry, and from how far. */
function landValueTable({ game, locale, wiki }: Writing): string {
	let { landValue, metres, spreads } = wiki.city;
	let change = new Intl.NumberFormat(locale.tag, { style: "percent", signDisplay: "exceptZero" });
	return markdownTable(
		[landValue.reason, landValue.homes, landValue.commerce, landValue.industry, landValue.reach],
		Object.entries(LAND_VALUE_EFFECTS)
			.sort(([, a], [, b]) => b.homes + b.commerce + b.industry - a.homes - a.commerce - a.industry)
			.map(([id, effect]) => [
				`**${nameIn(game.landValue.reasons, id)}**`,
				...[effect.homes, effect.commerce, effect.industry].map((share) =>
					share === 0 ? "–" : change.format(share),
				),
				effect.reach === 0 ? spreads : metres.replace("{$metres}", locale.integer(effect.reach)),
			]),
	);
}

/** A normal year, month by month, with the sun as solar farms feel it. */
function monthsTable({ locale, wiki }: Writing): string {
	let { degrees, millimetres, months, winds } = wiki.city;
	let normals = BUENOS_AIRES_CLIMATE.months;
	let sunMean = normals.reduce((sum, { irradiance }) => sum + irradiance, 0) / normals.length;
	let name = new Intl.DateTimeFormat(locale.tag, { month: "long", timeZone: "UTC" });
	return markdownTable(
		[months.month, months.temperature, months.rain, months.sun, months.wind],
		normals.map((normal, month) => {
			let label = name.format(Date.UTC(2000, month));
			return [
				`**${label.charAt(0).toUpperCase()}${label.slice(1)}**`,
				degrees.replace("{$degrees}", locale.integer(normal.temperature)),
				millimetres.replace("{$rain}", locale.integer(normal.rainfall)),
				locale.percent(normal.irradiance / sunMean),
				winds[Math.round(normal.windFrom / WIND_STEP) % winds.length] ?? "",
			];
		}),
	);
}

/** How strong the storm and the surge of a decade or a century are. */
function hazardsTable({ locale, wiki }: Writing): string {
	let { hazards, metres, millimetres, years } = wiki.city;
	let storm = BUENOS_AIRES_HAZARDS.find(({ kind }) => kind === "storm")?.magnitudes ?? [];
	let surge = BUENOS_AIRES_HAZARDS.find(({ kind }) => kind === "surge")?.magnitudes ?? [];
	let decimal = new Intl.NumberFormat(locale.tag, { maximumFractionDigits: 1 });
	return markdownTable(
		[hazards.event, hazards.storm, hazards.surge],
		storm.map(({ value, years: every }) => [
			`**${years.replace("{$years}", locale.integer(every))}**`,
			millimetres.replace("{$rain}", locale.integer(value)),
			metres.replace(
				"{$metres}",
				decimal.format(surge.find(({ years: each }) => each === every)?.value ?? 0),
			),
		]),
	);
}

/** The buildings that dirty the air most at full work, the worst first. */
function airTable(writing: Writing): string {
	let { locale, wiki } = writing;
	let { air, kilograms } = wiki.city;
	let decimal = new Intl.NumberFormat(locale.tag, { maximumFractionDigits: 1 });
	let weight = (value: number) =>
		value === 0 ? "–" : kilograms.replace("{$weight}", decimal.format(value));
	return markdownTable(
		[air.building, air.dust, air.nitrogen],
		Object.values(BUILDING_TYPES)
			.map(({ capabilities, id }) => ({
				id,
				dust: capabilities.pm25 ?? 0,
				nitrogen: capabilities.nox ?? 0,
			}))
			.filter(({ dust, nitrogen }) => dust + nitrogen >= NOTICEABLE_EMISSIONS)
			.sort((a, b) => b.dust + b.nitrogen - a.dust - a.nitrogen)
			.map(({ dust, id, nitrogen }) => [linkTo(id, writing), weight(dust), weight(nitrogen)]),
	);
}

/** The metres at which a building working on its own fades to the noise that starts to harm health. */
function quietDistance(soundPower: number): number {
	let distance = 1;
	while (pointSourceLevel(soundPower, distance) > NOISE_THRESHOLD_DB) distance++;
	return distance;
}

/** How far the loudest buildings are heard, the loudest first. */
function noiseTable(writing: Writing): string {
	let { locale, wiki } = writing;
	let { metres, noise } = wiki.city;
	return markdownTable(
		[noise.building, noise.reach],
		Object.values(BUILDING_TYPES)
			.map(({ capabilities, id }) => ({ id, loud: capabilities.soundPower ?? 0 }))
			.filter(({ loud }) => loud >= LOUD_BUILDING)
			.sort((a, b) => b.loud - a.loud)
			.map(({ id, loud }) => [
				linkTo(id, writing),
				metres.replace("{$metres}", locale.integer(quietDistance(loud))),
			]),
	);
}

/** The numbers and tables of these pages. */
export const CITY: Area = {
	numbers: {
		developers: {
			dailyShare: DAILY_DEMAND_SHARE,
			vacancyFrom: VALUATION_START,
			vacancyFull: VALUATION_FULL,
		},
		upkeep: {
			yearly: MAINTENANCE_RATE,
			yearsToPotholes: ROAD_YEARS_TO_POTHOLES,
			neglect: UNMAINTAINED_WEAR,
			resurface: RESURFACE_SHARE,
			patch: PATCH_SHARE,
			repairDays: REPAIR_DAYS,
			roadDays: ROAD_REPAIR_DAYS,
			repairRestores: REPAIR_RESTORES / FULL_CONDITION,
			repairPrice: (REPAIR_SHARE * REPAIR_RESTORES) / FULL_CONDITION,
		},
		earthwork: { hauled: DEFAULT_CONFIG.prices.earthworks * HAULAGE_FACTOR },
		metres: {
			air: AIR_KERNEL_RADIUS * AIR_CELL_TILES * DEFAULT_CONFIG.tileSizeMeters,
			noise: NOISE_RADIUS * AIR_CELL_TILES * DEFAULT_CONFIG.tileSizeMeters,
			startSide: START_AREA_TILES * DEFAULT_CONFIG.tileSizeMeters,
			neighbourhoodBlock: NEIGHBOURHOOD_BLOCK_TILES * DEFAULT_CONFIG.tileSizeMeters,
		},
		flooding: {
			damage: DAMAGE_PER_METRE / FULL_CONDITION,
			closedDays: DOWNTIME_DAYS_PER_METRE,
			drained: STREET_DRAINAGE,
		},
	},
	tables: {
		"city.densities": densitiesTable,
		"city.soils": soilsTable,
		"city.foundations": foundationsTable,
		"city.roads": roadsTable,
		"city.land-value": landValueTable,
		"city.months": monthsTable,
		"city.hazards": hazardsTable,
		"city.air": airTable,
		"city.noise": noiseTable,
	},
};
