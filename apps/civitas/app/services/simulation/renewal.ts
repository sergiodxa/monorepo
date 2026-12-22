/**
 * Which public buildings are worth renovating: each government building whose renovation to the
 * current era's technologies pays for itself within a payback period, with its cost, downtime and
 * yearly saving, so a player can approve it or an automatic policy can order it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Building } from "./types";
import type { World } from "./world";

import { toCentavos } from "./money";
import { figuresOf, renovationFigures } from "./technology";

/** A renovation of a public building that pays for itself, and what it costs and saves. */
export interface RenewalCandidate {
	government: string;
	building: string;
	/** The building type. */
	kind: string;
	/** The technologies the renovation adds. */
	adds: string[];
	/** In centavos. */
	cost: number;
	days: number;
	/** Upkeep, bills and output value gained a year, in centavos. */
	yearlySaving: number;
}

/** Years a renovation's savings may take to repay its cost for it to be worth listing. */
export const PAYBACK_YEARS = 10;

/** Hours in a year, for turning a kW figure into a year's kWh. */
const HOURS_PER_YEAR = 8_760;

/**
 * Every government building that is operating and worth renovating, in id order: its yearly
 * saving repays the renovation within `PAYBACK_YEARS`. Savings count lower upkeep, lower power
 * and water bills at the scenario's tariffs, and added power or water output at the same tariffs.
 */
export function renewalCandidates(world: World): RenewalCandidate[] {
	let candidates: RenewalCandidate[] = [];
	let governments = new Map(
		Object.values(world.data.governments).map((government) => [government.account, government.id]),
	);
	for (let building of world.buildings()) {
		let government = governments.get(building.owner);
		if (government === undefined || building.status !== "operating") continue;
		let candidate = candidateFor(world, building, government);
		if (candidate !== null) candidates.push(candidate);
	}
	return candidates.sort((a, b) => (a.building < b.building ? -1 : 1));
}

/** One building's renovation, or null when none is possible or it would not repay itself. */
function candidateFor(
	world: World,
	building: Building,
	government: string,
): RenewalCandidate | null {
	let type = world.content.buildings[building.type];
	if (type === undefined) return null;
	let recorded = building.technology ?? type.requires ?? [];
	let settings = world.data.config.settings;
	let renovation = renovationFigures(type, recorded, settings, world.data.time);
	if (renovation === null) return null;
	let before = figuresOf(building, world.content);
	let after = renovation.figures;
	let prices = world.data.config.prices;
	let gain = (field: keyof typeof after.capabilities) =>
		(after.capabilities[field] ?? 0) - (before.capabilities[field] ?? 0);
	let yearly =
		(before.monthlyUpkeep - after.monthlyUpkeep) * 12 +
		(gain("electricityProduction") - gain("electricityDemand")) *
			HOURS_PER_YEAR *
			prices.electricityTariff +
		(gain("waterProduction") - gain("waterDemand")) * 365 * prices.waterTariff;
	let cost = toCentavos(renovation.cost);
	let yearlySaving = toCentavos(yearly);
	if (yearlySaving <= 0 || cost > yearlySaving * PAYBACK_YEARS) return null;
	return {
		government,
		building: building.id,
		kind: building.type,
		adds: renovation.technology.filter((id) => !recorded.includes(id)),
		cost,
		days: renovation.days,
		yearlySaving,
	};
}
