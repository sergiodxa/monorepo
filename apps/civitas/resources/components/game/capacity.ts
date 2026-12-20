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

import type { Locale } from "./language";

/** How full a building is and what is holding it back. */
export interface Capacity {
	/** Residents or workers against what the building takes, or null for a building with neither. */
	use: { filled: number; capacity: number; noun: "residents" | "workers" } | null;
	/** The reasons, in the order the player would fix them. */
	reasons: string[];
}

/**
 * How full `building` is and why it is not fuller. A building with no road gets that one
 * reason, since utilities reach buildings along roads; one under construction gets none yet.
 */
export function capacityOf(locale: Locale, building: Building): Capacity {
	let type = BUILDING_TYPES[building.type];
	let capabilities = type?.capabilities ?? {};
	let use = useOf(building, capabilities.housing, capabilities.jobs);
	if (building.status !== "operating") return { use, reasons: [] };
	let reasons: string[] = [];
	if (building.network === null) {
		return {
			use,
			reasons: [locale.t("capacity.noRoad")],
		};
	}
	if (!building.connected) {
		reasons.push(locale.t("capacity.unconnected"));
	}
	if ((capabilities.electricityDemand ?? 0) > 0 && building.service.electricity < 1) {
		reasons.push(
			locale.t("capacity.electricity", { share: locale.percent(building.service.electricity) }),
		);
	}
	if ((capabilities.waterDemand ?? 0) > 0 && building.service.water < 1) {
		reasons.push(locale.t("capacity.water", { share: locale.percent(building.service.water) }));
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
