/**
 * Why a selected building runs below what it could hold or employ, read from what the engine
 * already recorded on it: its road, its route to the highway, and the share of its electricity
 * and water demand being met. Each reason comes with what the player can do about it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Building } from "~/app/services/simulation/types";

import { BUILDING_TYPES } from "~/app/services/simulation/catalog";

/** How full a building is and what is holding it back. */
export interface Capacity {
	/** Residents or workers against what the building takes, or null for a building with neither. */
	use: { filled: number; capacity: number; noun: "residents" | "workers" } | null;
	/** The reasons, in the order the player would fix them. */
	reasons: string[];
}

/** Shares are shown in whole percent. */
const PERCENT = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 0 });

/**
 * How full `building` is and why it is not fuller. A building with no road gets that one
 * reason, since utilities reach buildings along roads; one under construction gets none yet.
 */
export function capacityOf(building: Building): Capacity {
	let type = BUILDING_TYPES[building.type];
	let capabilities = type?.capabilities ?? {};
	let use = useOf(building, capabilities.housing, capabilities.jobs);
	if (building.status !== "operating") return { use, reasons: [] };
	let reasons: string[] = [];
	if (building.network === null) {
		return {
			use,
			reasons: [
				"No road touches it, so neither people nor electricity and water, which run along roads, can reach it: build a road along its edge.",
			],
		};
	}
	if (!building.connected) {
		reasons.push(
			"Its road does not reach the highway, so nobody from outside can get to it: connect the street.",
		);
	}
	if ((capabilities.electricityDemand ?? 0) > 0 && building.service.electricity < 1) {
		reasons.push(
			`It gets ${PERCENT.format(building.service.electricity)} of the electricity it needs: add a generator or a solar farm to its grid.`,
		);
	}
	if ((capabilities.waterDemand ?? 0) > 0 && building.service.water < 1) {
		reasons.push(
			`It gets ${PERCENT.format(building.service.water)} of the water it needs: add a water pump to its network.`,
		);
	}
	return { use, reasons };
}

/** The residents or workers the building holds against its room for them. */
function useOf(
	building: Building,
	housing: number | undefined,
	jobs: number | undefined,
): Capacity["use"] {
	if (housing !== undefined) {
		return { filled: building.residents, capacity: housing, noun: "residents" };
	}
	if (jobs !== undefined) return { filled: building.workers, capacity: jobs, noun: "workers" };
	return null;
}
