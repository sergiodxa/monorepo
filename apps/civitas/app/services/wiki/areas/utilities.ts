/**
 * What the wiki works out about water, sewage, waste, power, gas and internet, and the buildings that provide them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { markdownTable } from "@sdxc/wiki";

import type { Capabilities } from "~/app/services/simulation/catalog";
import type { UtilityNetwork } from "~/app/services/simulation/utility-networks";

import { DAY, HOUR, MONTH, YEAR } from "~/app/services/simulation/calendar";
import { BUILDING_TYPES } from "~/app/services/simulation/catalog";
import {
	BUENOS_AIRES_CLIMATE,
	normalWeather,
	sunlightFactor,
	WATER_PER_RESIDENT_PER_DEGREE,
} from "~/app/services/simulation/climate";
import { dieselPrice, gasPrice, GENERATOR_LITRES_PER_KWH } from "~/app/services/simulation/fuel";
import { BUENOS_AIRES_RIVER, firmRiverAllowance } from "~/app/services/simulation/hydrology";
import { LAND_VALUE_EFFECTS, LITTER_LAND_SHARE } from "~/app/services/simulation/land-value";
import { RIVER_APPROVAL } from "~/app/services/simulation/opinion";
import {
	RESERVOIR_MAX_FEEDER_TILES,
	RESERVOIR_MAX_TILES,
} from "~/app/services/simulation/reservoirs";
import {
	BED_HALF_LIFE_DAYS,
	DREDGE_MAX_REACHES,
	REACH_METRES,
	RIVER_WORTH,
	riverGrade,
	riverWorth,
	treatmentFactor,
} from "~/app/services/simulation/river-quality";
import { TANK_DRAIN_PER_DAY, TANK_FILL_PER_DAY } from "~/app/services/simulation/systems/utilities";
import { networkKind } from "~/app/services/simulation/utility-networks";
import {
	RECYCLED_MATERIAL_PRICE,
	TRUCK_PAYLOAD,
	TRUCK_TONNES_PER_DAY,
} from "~/app/services/simulation/waste";
import { CLOSING_PER_DAY, REOPENING_PER_DAY } from "~/app/services/simulation/water-rationing";
import { DEFAULT_CONFIG } from "~/app/services/simulation/world";

import type { Writing } from "../words";

import { capitalized, nameIn } from "../words";

import type { Area } from "./area";

/** Square metres in a hectare. */
const HECTARE = 10_000;

/** Litres in a m³. */
const LITRES = 1_000;

/** Metres in a kilometre. */
const KILOMETRE = 1_000;

/** Hours in a day. */
const DAY_HOURS = DAY / HOUR;

/** What a solar farm makes in each normal month, against its rated output. */
const SUNSHINE = BUENOS_AIRES_CLIMATE.months.map((_, month) =>
	sunlightFactor(normalWeather(BUENOS_AIRES_CLIMATE, month), BUENOS_AIRES_CLIMATE),
);

/** What the river's pumps can count on in a dry month, m³ a day. */
const DRY_RIVER = firmRiverAllowance(BUENOS_AIRES_RIVER, BUENOS_AIRES_CLIMATE.months, MONTH / DAY);

/** Tonnes the trucks of a depot collect in a day. */
function tonnesOf(depot: "wasteDepot" | "wasteDepotLarge"): number {
	return (BUILDING_TYPES[depot]?.capabilities.wasteTrucks ?? 0) * TRUCK_TONNES_PER_DAY;
}

/** The share of what the city adds to the river that an aeration barge has taken out by its last stretch. */
function aerated(): number {
	let { reaches = 0, removes = 0 } = BUILDING_TYPES["riverAerator"]?.riverCleaning ?? {};
	return 1 - (1 - removes) ** reaches;
}

/** What the materials sorted out of a tonne of waste sell for. */
function soldPerTonne(): number {
	let share = BUILDING_TYPES["recyclingPlant"]?.capabilities.wasteDiverted ?? 0;
	return share * RECYCLED_MATERIAL_PRICE;
}

/** The electricity an incinerator with a full load gets from each tonne, kWh. */
function kilowattHoursPerTonne(): number {
	let { electricityProduction = 0, wasteBurning = 1 } =
		BUILDING_TYPES["incinerator"]?.capabilities ?? {};
	return (electricityProduction * DAY_HOURS) / wasteBurning;
}

/** A number as the language writes it, with the digits a table needs. */
function plain(value: number, { locale }: Writing): string {
	return new Intl.NumberFormat(locale.tag, { maximumFractionDigits: 2 }).format(value);
}

/** A share with the sign of what it does to a price. */
function signed(share: number, { locale }: Writing): string {
	return new Intl.NumberFormat(locale.tag, {
		style: "percent",
		signDisplay: "exceptZero",
		maximumFractionDigits: 1,
	}).format(share);
}

/** Two ends of a range, or the one number when they are the same. */
function range(from: string, to: string, { wiki }: Writing): string {
	if (from === to) return from;
	return wiki.utilities.grades.range.replace("{$from}", from).replace("{$to}", to);
}

/** A share in whole hundredths, for what is a rough figure to a player. */
function rounded(share: number): number {
	return Math.round(share * 100) / 100;
}

/** Each grade of river water: the organic matter it goes with, and what it does to a city's costs and banks. */
function riverGrades(writing: Writing): string {
	let { game, wiki } = writing;
	let words = wiki.utilities.grades;
	let limits = RIVER_WORTH.map(([bod]) => bod);
	let worst = limits.at(-1) ?? 0;
	let factor = (bod: number) => `×${plain(treatmentFactor(bod), writing)}`;
	let worth = (bod: number) => signed(LAND_VALUE_EFFECTS.river.homes * riverWorth(bod), writing);
	let grades = limits.map((to, index) => {
		let from = limits[index - 1] ?? 0;
		return [
			capitalized(nameIn(game.inspector.riverGrades, riverGrade(to))),
			range(plain(from, writing), plain(to, writing), writing),
			range(factor(from), factor(to), writing),
			range(worth(from), worth(to), writing),
		];
	});
	let foul = [
		capitalized(nameIn(game.inspector.riverGrades, riverGrade(Infinity))),
		words.over.replace("{$from}", plain(worst, writing)),
		range(factor(worst), factor(Infinity), writing),
		worth(Infinity),
	];
	return markdownTable(
		[words.water, words.organic, words.treatment, words.bank],
		[...grades, foul],
	);
}

/** The lines a network may be laid with: their price, what each carries and what it loses on the way. */
function lines(network: UtilityNetwork, carries: "power" | "water", writing: Writing): string {
	let words = writing.wiki.utilities.lines;
	return markdownTable(
		[words.line, words.price, words[carries], words.loss],
		networkKind(network).designs.map((design) => [
			nameIn(writing.game.networkDesigns, design.id),
			writing.locale.money(design.costPerMeter),
			plain(design.capacity, writing),
			signed(design.lossPerKm, writing).replace("+", ""),
		]),
	);
}

/** What a kWh costs a government in fuel or in fees at the starting price of oil, by each source, cheapest first. */
function powerPrices(writing: Writing): string {
	let { game, locale, wiki } = writing;
	let words = wiki.utilities.prices;
	let sources = Object.values(BUILDING_TYPES)
		.filter(({ category }) => category === "power")
		.map(({ capabilities, id, requires }) => {
			let diesel = requires?.includes("diesel-generation") ? GENERATOR_LITRES_PER_KWH : 0;
			return {
				name: `[[${nameIn(game.buildings, id)}]]`,
				price:
					(capabilities.electricityPrice ?? 0) +
					(capabilities.gasPerKWh ?? 0) * gasPrice() +
					diesel * dieselPrice(),
			};
		});
	let region = { name: words.region, price: DEFAULT_CONFIG.prices.electricityImport };
	return markdownTable(
		[words.source, words.price],
		[...sources, region]
			.sort((a, b) => a.price - b.price)
			.map(({ name, price }) => [name, locale.price(price)]),
	);
}

/** How many times the first building outdoes the second in something its type says, to one decimal. */
function times(larger: string, smaller: string, field: keyof Capabilities | "cost" | "upkeep") {
	return Math.round((amountOf(larger, field) / amountOf(smaller, field)) * 10) / 10;
}

/** What a building costs, or how much of a capability it has. */
function amountOf(id: string, field: keyof Capabilities | "cost" | "upkeep"): number {
	let type = BUILDING_TYPES[id];
	if (field === "cost") return type?.constructionCost ?? 0;
	if (field === "upkeep") return type?.monthlyUpkeep ?? 0;
	return Number(type?.capabilities[field] ?? 0);
}

/** The numbers and tables of these pages. */
export const UTILITIES: Area = {
	numbers: {
		utilities: {
			sun: { most: rounded(Math.max(...SUNSHINE)), least: rounded(Math.min(...SUNSHINE)) },
			tank: { empties: DAY_HOURS / TANK_DRAIN_PER_DAY, fills: DAY_HOURS / TANK_FILL_PER_DAY },
			dryRiver: DRY_RIVER,
			dryPumps: Math.floor(
				DRY_RIVER / (BUILDING_TYPES["waterPump"]?.capabilities.waterProduction ?? 1),
			),
			rationing: { closing: 1 / CLOSING_PER_DAY, reopening: 1 / REOPENING_PER_DAY },
			reservoir: {
				hectares: (RESERVOIR_MAX_TILES * DEFAULT_CONFIG.tileSizeMeters ** 2) / HECTARE,
				reach: (RESERVOIR_MAX_FEEDER_TILES * DEFAULT_CONFIG.tileSizeMeters) / KILOMETRE,
			},
			dredge: DREDGE_MAX_REACHES * REACH_METRES,
			aerated: rounded(aerated()),
			litterLand: rounded(LITTER_LAND_SHARE),
			dieselKwh: GENERATOR_LITRES_PER_KWH * dieselPrice(),
			heatLitres: WATER_PER_RESIDENT_PER_DEGREE * LITRES,
			bedYears: Math.round((BED_HALF_LIFE_DAYS * DAY) / YEAR),
			approval: { foul: RIVER_APPROVAL * 100, clean: RIVER_APPROVAL * riverWorth(0) * 100 },
			times: {
				contractMedium: times("gridContractMedium", "gridContractSmall", "electricityProduction"),
				chargeMedium: times("gridContractMedium", "gridContractSmall", "upkeep"),
				chargeLarge: times("gridContractLarge", "gridContractMedium", "upkeep"),
				wellField: times("wellField", "well", "waterProduction"),
				aqueduct: times("aqueductStationLarge", "aqueductStation", "waterProduction"),
				plant: times("treatmentPlant", "treatmentPlantSmall", "wastewaterTreatment"),
				plantCost: times("treatmentPlant", "treatmentPlantSmall", "cost"),
				plantLarge: times("treatmentPlantLarge", "treatmentPlant", "wastewaterTreatment"),
				pretreatment: times("pretreatmentWorks", "treatmentPlantLarge", "wastewaterTreatment"),
				estuarySmall: times("estuaryPlantSmall", "estuaryPlantStarter", "waterProduction"),
				estuarySmallCost: times("estuaryPlantSmall", "estuaryPlantStarter", "cost"),
				estuaryLarge: times("estuaryPlantLarge", "estuaryPlantSmall", "waterProduction"),
				estuaryFirst: times("estuaryWorksFirstStage", "estuaryPlantLarge", "waterProduction"),
				depot: times("wasteDepotLarge", "wasteDepot", "wasteTrucks"),
				depotCost: times("wasteDepotLarge", "wasteDepot", "cost"),
				landfill: times("landfill", "openDump", "wasteFill"),
			},
			trips: TRUCK_TONNES_PER_DAY / TRUCK_PAYLOAD,
			depot: { small: tonnesOf("wasteDepot"), large: tonnesOf("wasteDepotLarge") },
			burnedTonne: kilowattHoursPerTonne(),
			sortedTonne: soldPerTonne(),
			nuisance: {
				dump: -LAND_VALUE_EFFECTS.dump.homes,
				landfill: -LAND_VALUE_EFFECTS.landfill.homes,
				lagoons: -LAND_VALUE_EFFECTS.lagoons.homes,
				dirty: -LAND_VALUE_EFFECTS.dirty.homes,
				overflow: -LAND_VALUE_EFFECTS.overflow.homes,
			},
		},
	},
	tables: {
		"river-grades": riverGrades,
		"power-prices": powerPrices,
		"power-lines": (writing) => lines("electricity", "power", writing),
		"water-lines": (writing) => lines("water", "water", writing),
	},
};
