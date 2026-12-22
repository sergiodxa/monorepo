/**
 * Why a selected building runs below what it could hold or employ, read from what the engine
 * already recorded on it: its road, its route to the highway, the share of its electricity and
 * water demand being met, and for a school or clinic its qualified staff. Each reason comes with
 * what the player can do about it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";

import type { Building, Stats } from "~/app/services/simulation/types";

import { givesCare } from "~/app/services/simulation/care-kinds";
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
export function capacityOf(
	locale: Locale,
	building: Building,
	stats?: Pick<Stats, "education" | "healthcare">,
): Capacity {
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
	let staff = iife(() => {
		if ((capabilities.education ?? 0) > 0)
			return { key: "capacity.teachers" as const, posts: stats?.education.staff };
		if (givesCare(capabilities))
			return { key: "capacity.clinicians" as const, posts: stats?.healthcare.staff };
		return null;
	});
	if (staff?.posts !== undefined && staff.posts.needed > 0) {
		let filled = Math.min(1, (staff.posts.local + staff.posts.regional) / staff.posts.needed);
		if (filled < 1) reasons.push(locale.t(staff.key, { share: locale.percent(filled) }));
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
