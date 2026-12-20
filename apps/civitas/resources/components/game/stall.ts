/**
 * Why a city stopped growing, read from the page's mirror: the zones whose demand no developer
 * is answering, and whether electricity or water has no room left for another building. The
 * game's hint turns it into advice; the rules themselves stay in the worker.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ZoneName } from "~/app/services/simulation/catalog";

import { ZONE, typesForZone } from "~/app/services/simulation/catalog";

import type { WorldView } from "./view";

/** Why the city stalled: the zones with demand, and which utility has no room left. */
export interface Stall {
	/** The zones with demand; empty when no land is zoned yet. */
	zones: ZoneName[];
	electricity: boolean;
	water: boolean;
}

/** The zones a stall can name, with the zone code their buildings need. */
const DEMAND_ZONES = [
	{ name: "residential", code: ZONE.residential },
	{ name: "commercial", code: ZONE.commercial },
	{ name: "industrial", code: ZONE.industrial },
] as const;

/**
 * The stall, or null while the city is growing. Construction lasts days and developers look
 * for lots daily, so demand with nothing under construction means no building fits: no lot
 * qualifies, or a utility's spare supply is below every waiting zone's smallest building.
 */
export function findStall(view: WorldView): Stall | null {
	for (let building of view.buildings.values()) {
		if (building.status === "construction") return null;
	}
	let { demand, electricity, water } = view.stats;
	let waiting = DEMAND_ZONES.filter((zone) => demand[zone.name] > 0);
	if (waiting.length === 0) return null;
	let needs = waiting.flatMap((zone) => typesForZone(zone.code)).map((type) => type.capabilities);
	let smallest = (key: "electricityDemand" | "waterDemand") =>
		Math.min(...needs.map((capabilities) => capabilities[key] ?? 0));
	let stall: Stall = {
		zones: waiting.map((zone) => zone.name),
		electricity: electricity.supply - electricity.demand < smallest("electricityDemand"),
		water: water.supply - water.demand < smallest("waterDemand"),
	};
	if (view.buildings.size > 0) return stall;
	for (let y = 0; y < view.height; y++) {
		for (let x = 0; x < view.width; x++) {
			if (view.layers.zoning.get({ x, y }) !== ZONE.none) return stall;
		}
	}
	return { ...stall, zones: [] };
}
