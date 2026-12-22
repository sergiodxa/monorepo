/**
 * The power supplies a government could buy today, costed the way water sources are: per kWh
 * over the life at 80% use, the build spread over 40 years at 6%, so one comparison and one
 * player rule serve both utilities. Also each type's terms as a build card shows them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingType, Capabilities } from "./catalog";
import type { TechnologyFigures } from "./technology";
import type { World } from "./world";

import {
	grantedTechnologies,
	INTERCONNECTION_DEMAND,
	INTERCONNECTION_TECHNOLOGIES,
	regionalGrantor,
} from "./agreements";
import { HOUR, MONTH } from "./calendar";
import { POWER_FOR_CATEGORY } from "./commands";
import { BASE_WHOLESALE, dieselPrice, GENERATOR_LITRES_PER_KWH, gasPrice } from "./fuel";
import { CENTAVOS_PER_UNIT, toCentavos } from "./money";
import { utilityTariff } from "./policies";
import {
	applyTechnologies,
	BUENOS_AIRES_ERA_TABLE,
	availableTechnologies,
	constructionFigures,
	yearAt,
} from "./technology";

/** The share of its rating a supply is costed at running, as water sources are. */
export const AVERAGE_USE = 0.8;

/** The months a supply's build cost is spread over when costing its power. */
const WORKS_LIFE_MONTHS = 40 * 12;

/** The yearly interest that spread is charged at. */
const WORKS_INTEREST = 0.06;

/** How a supply makes its power, which says what moves its running cost. */
export type PowerKind = "contract" | "gas" | "solar" | "diesel" | "other";

/** One supply a government could build now. */
export interface PowerOffer {
	kind: PowerKind;
	/** The building type to place with an ordinary `place-building` command. */
	building: string;
	/** Power plants stand on any buildable, nearly level ground. */
	site: "anywhere";
	/** kW it is rated for. */
	capacity: number;
	/** kW it delivers at any hour: its rating, or none for solar, which goes dark at night. */
	firm: number;
	/** Currency units per kWh over its life at `AVERAGE_USE`: fuel or contract fee, upkeep and build. */
	unitCost: number;
	/** Currency units to build or sign it. */
	upfront: number;
}

/** What a type takes before a government may start one, when it cannot yet. */
export type PowerGate =
	| { kind: "population"; residents: number }
	/**
	 * A technology its era has not brought; `grantor` and `threshold` (kW the city must draw) are
	 * set when an interconnection agreement with that government opens it early.
	 */
	| { kind: "technology"; technology: string; grantor?: string; threshold?: number }
	| { kind: "gas" };

/** A power type's terms as its build card shows them. */
export interface PowerTerms {
	/** Centavos per kWh over its life at `AVERAGE_USE`, unrounded, since a kWh costs a fraction of one. */
	costPerKWh: number;
	/** Months its margin at the household tariff takes to repay its build cost; null when it never does. */
	paybackMonths: number | null;
	/** A grid contract's price per kWh and its monthly capacity charge, in centavos. */
	contract?: { pricePerKWh: number; capacityCharge: number };
	/** What it waits for; absent when a government may start one now. */
	gate?: PowerGate;
}

/**
 * Every power supply `actor` may start in `world` now, cheapest kWh first: types its government
 * has the power to build, whose technology is available, whose city is large enough and, for gas
 * plants, in a game with gas on. Costs use this month's fuel prices, so the order follows oil.
 */
export function powerOffers(world: World, actor: string): PowerOffer[] {
	let government = world.data.governments[actor];
	if (government === undefined) return [];
	let offers: PowerOffer[] = [];
	let granted = grantedTechnologies(world, actor);
	for (let type of powerTypes(world)) {
		let power = POWER_FOR_CATEGORY[type.category];
		if (power === undefined || !government.powers.includes(power)) continue;
		if (gateOf(world, type, granted) !== undefined) continue;
		let figures = constructionFigures(
			type,
			world.data.config.settings,
			world.data.time,
			granted,
		)?.figures;
		if (figures === undefined) continue;
		let rated = figures.capabilities.electricityProduction ?? 0;
		let kind = kindOf(type, figures.capabilities);
		offers.push({
			kind,
			building: type.id,
			site: "anywhere",
			capacity: rated,
			firm: kind === "solar" ? 0 : rated,
			unitCost: costPerKWh(world, type, figures),
			upfront: figures.constructionCost,
		});
	}
	return offers.sort((a, b) => a.unitCost - b.unitCost || a.building.localeCompare(b.building));
}

/**
 * The terms of power type `typeId` today, for a build card: its cost per kWh, how long it takes
 * to repay at the household tariff, a contract's price and charge, and what gates it if anything
 * does. Null for a type that makes no power. A gated type is costed at the figures it would have.
 */
export function powerTerms(world: World, typeId: string): PowerTerms | null {
	let type = world.content.buildings[typeId];
	if (type === undefined || type.category !== "power") return null;
	let granted = grantedTechnologies(world, world.data.player.government);
	let figures =
		constructionFigures(type, world.data.config.settings, world.data.time, granted)?.figures ??
		applyTechnologies(type, type.requires ?? []);
	let rated = figures.capabilities.electricityProduction ?? 0;
	if (rated <= 0) return null;
	let perKWh = costPerKWh(world, type, figures);
	let { city } = world.data;
	let tariff = utilityTariff(world.data, world.municipality, city.households, "electricity");
	let kWhPerMonth = rated * AVERAGE_USE * (MONTH / HOUR);
	let margin = (tariff - runningCost(world, type, figures.capabilities)) * kWhPerMonth;
	let net = margin - figures.monthlyUpkeep;
	let price = figures.capabilities.electricityPrice;
	let gate = gateOf(world, type, granted);
	return {
		costPerKWh: perKWh * CENTAVOS_PER_UNIT,
		paybackMonths: net > 0 ? figures.constructionCost / net : null,
		...(price === undefined
			? {}
			: {
					contract: {
						pricePerKWh: price * CENTAVOS_PER_UNIT,
						capacityCharge: toCentavos(figures.monthlyUpkeep),
					},
				}),
		...(gate === undefined ? {} : { gate }),
	};
}

/** The gate of a missing technology, naming who can grant it early when an agreement can. */
function technologyGate(world: World, technology: string): PowerGate {
	let grantor = INTERCONNECTION_TECHNOLOGIES.includes(technology) ? regionalGrantor(world) : null;
	if (grantor === null) return { kind: "technology", technology };
	return { kind: "technology", technology, grantor, threshold: INTERCONNECTION_DEMAND };
}

/** The government-built types that make power, in catalog order. */
function powerTypes(world: World): BuildingType[] {
	return Object.values(world.content.buildings).filter(
		(type) =>
			type.category === "power" &&
			type.developer === "government" &&
			(type.capabilities.electricityProduction ?? 0) > 0,
	);
}

/** What keeps a government from starting `type` now: too few residents, a technology, or gas off. */
function gateOf(
	world: World,
	type: BuildingType,
	granted: ReadonlyArray<string> = [],
): PowerGate | undefined {
	let { settings } = world.data.config;
	let available = [
		...availableTechnologies(BUENOS_AIRES_ERA_TABLE, yearAt(settings.startYear, world.data.time), {
			retire: settings.retireTechnology === "by-era",
		}),
		...granted,
	];
	let missing = (type.requires ?? []).find((id) => !available.includes(id));
	if (missing !== undefined) return technologyGate(world, missing);
	let residents = type.minimumPopulation ?? 0;
	if (world.data.stats.population < residents) return { kind: "population", residents };
	if ((type.capabilities.gasPerKWh ?? 0) > 0 && settings.gas === "off") return { kind: "gas" };
	return undefined;
}

/** Currency units a kWh costs over a supply's life at `AVERAGE_USE`, its build repaid as a loan. */
function costPerKWh(world: World, type: BuildingType, figures: TechnologyFigures): number {
	let rated = figures.capabilities.electricityProduction ?? 0;
	let kWhPerMonth = rated * AVERAGE_USE * (MONTH / HOUR);
	let rate = WORKS_INTEREST / 12;
	let repayment = (figures.constructionCost * rate) / (1 - (1 + rate) ** -WORKS_LIFE_MONTHS);
	let fixed = (repayment + figures.monthlyUpkeep) / kWhPerMonth;
	return runningCost(world, type, figures.capabilities) + fixed;
}

/** Currency units each kWh costs in fuel or contract fee at this month's prices. */
function runningCost(world: World, type: BuildingType, capabilities: Capabilities): number {
	let wholesale = world.data.fuel?.wholesale ?? BASE_WHOLESALE;
	let diesel = kindOf(type, capabilities) === "diesel";
	return (
		(capabilities.electricityPrice ?? 0) +
		(capabilities.gasPerKWh ?? 0) * gasPrice(wholesale) +
		(diesel ? GENERATOR_LITRES_PER_KWH * dieselPrice(wholesale) : 0)
	);
}

/** What makes a supply's power: a contract's fee, gas, the sun, diesel, or none of those. */
function kindOf(type: BuildingType, capabilities: Capabilities): PowerKind {
	if (capabilities.electricityPrice !== undefined) return "contract";
	if ((capabilities.gasPerKWh ?? 0) > 0) return "gas";
	if ((capabilities.sunlight ?? 0) > 0) return "solar";
	if (type.requires?.includes("diesel-generation") === true) return "diesel";
	return "other";
}
