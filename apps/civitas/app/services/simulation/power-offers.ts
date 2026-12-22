/**
 * The power supplies a government could buy today, each with its firm capacity, what a kWh costs
 * over its life and what it costs up front, cheapest first. A pure reader for the scripted player
 * and advisors, so neither needs to know each design to compare a contract with a plant.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingType, Capabilities } from "./catalog";
import type { World } from "./world";

import { HOUR, YEAR } from "./calendar";
import { POWER_FOR_CATEGORY } from "./commands";
import { BASE_WHOLESALE, dieselPrice, GENERATOR_LITRES_PER_KWH, gasPrice } from "./fuel";
import { constructionFigures } from "./technology";

/** The share of its rating a plant runs at on average over a year, the basis of its unit cost. */
export const AVERAGE_USE = 0.8;

/** Years a build cost is spread over in a unit cost. */
const LIFETIME_YEARS = 25;

/** How a supply makes its power, which says what moves its running cost. */
export type PowerKind = "contract" | "gas" | "solar" | "diesel" | "other";

/** One supply a government could build now. */
export interface PowerOffer {
	kind: PowerKind;
	/** The building type to place with an ordinary `place-building` command. */
	building: string;
	/** kW it delivers at any hour; 0 for solar, which delivers nothing at night. */
	capacity: number;
	/** Currency units per kWh over its life at `AVERAGE_USE`: fuel or contract fee, upkeep and build. */
	unitCost: number;
	/** Currency units to build or sign it. */
	upfront: number;
}

/**
 * Every power supply `actor` may build in `world` now, cheapest kWh first: types its government
 * has the power to build, whose technology is available, whose city is large enough and, for gas
 * plants, in a game with gas on. Prices are this month's, so the order follows the oil price.
 */
export function powerOffers(world: World, actor: string): PowerOffer[] {
	let government = world.data.governments[actor];
	if (government === undefined) return [];
	let { settings } = world.data.config;
	let wholesale = world.data.fuel?.wholesale ?? BASE_WHOLESALE;
	let offers: PowerOffer[] = [];
	for (let type of Object.values(world.content.buildings)) {
		if (type.category !== "power" || type.developer !== "government") continue;
		let power = POWER_FOR_CATEGORY[type.category];
		if (power === undefined || !government.powers.includes(power)) continue;
		if (world.data.stats.population < (type.minimumPopulation ?? 0)) continue;
		let figures = constructionFigures(type, settings, world.data.time)?.figures;
		let rated = figures?.capabilities.electricityProduction ?? 0;
		if (figures === undefined || rated <= 0) continue;
		let gas = figures.capabilities.gasPerKWh ?? 0;
		if (gas > 0 && settings.gas === "off") continue;
		let kind = kindOf(type, figures.capabilities);
		let running =
			(figures.capabilities.electricityPrice ?? 0) +
			gas * gasPrice(wholesale) +
			(kind === "diesel" ? GENERATOR_LITRES_PER_KWH * dieselPrice(wholesale) : 0);
		let kWhPerYear = rated * AVERAGE_USE * (YEAR / HOUR);
		let fixed = figures.monthlyUpkeep * 12 + figures.constructionCost / LIFETIME_YEARS;
		offers.push({
			kind,
			building: type.id,
			capacity: kind === "solar" ? 0 : rated,
			unitCost: running + fixed / kWhPerYear,
			upfront: figures.constructionCost,
		});
	}
	return offers.sort((a, b) => a.unitCost - b.unitCost || a.building.localeCompare(b.building));
}

/** What makes a supply's power: a contract's fee, gas, the sun, diesel, or none of those. */
function kindOf(type: BuildingType, capabilities: Capabilities): PowerKind {
	if (capabilities.electricityPrice !== undefined) return "contract";
	if ((capabilities.gasPerKWh ?? 0) > 0) return "gas";
	if ((capabilities.sunlight ?? 0) > 0) return "solar";
	if (type.requires?.includes("diesel-generation") === true) return "diesel";
	return "other";
}
