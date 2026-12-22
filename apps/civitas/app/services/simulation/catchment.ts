/**
 * Who reaches which school or clinic: demand starts in the districts where residents live and
 * travels over the road network's district travel times to sites within a time limit, nearest
 * first, so a city served by distant or full buildings leaves people unserved, and says why.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AccessShortfall } from "./access";
import type { Building } from "./types";
import type { World } from "./world";

import { allocate } from "./access";
import { splitByProfile } from "./demography";
import { districtOf, travelSkims } from "./zones";

/** A building and the people it can serve today. */
export interface Site {
	building: Building;
	capacity: number;
}

/** A building and the qualified posts it needs filled to run at full capacity. */
export interface Post {
	building: Building;
	needed: number;
}

/** People served together, and their trip one way by road. */
export interface Trip {
	count: number;
	minutes: number;
	km: number;
}

/** What one service's allocation reached. */
export interface Reach {
	served: number;
	/** People served at each building, by building id. */
	byBuilding: Record<string, number>;
	/** Each group served and its trip one way, longest trips last. */
	trips: Trip[];
	unmet: Record<AccessShortfall, number>;
}

/**
 * Sends `demand` people from the districts residents live in, in proportion to residents, to
 * `sites` no more than `maxMinutes` away by road. While nobody is housed yet, every site is in
 * reach, so a city keeps its service through the day its census first runs.
 */
export function reach(
	world: World,
	demand: number,
	sites: ReadonlyArray<Site>,
	maxMinutes: number,
): Reach {
	let residents = new Map<number, number>();
	for (let building of world.buildings()) {
		if (building.residents === 0) continue;
		let district = districtOf(world, building);
		residents.set(district, (residents.get(district) ?? 0) + building.residents);
	}
	let homes = [...residents.keys()].sort((a, b) => a - b);
	let shares =
		homes.length === 0
			? [demand]
			: splitByProfile(
					demand,
					homes.map((d) => residents.get(d) ?? 0),
				);
	let origins = shares.map((count, index) => ({ id: String(homes[index] ?? -1), demand: count }));
	let destinations = sites.map((site) => ({ id: site.building.id, capacity: site.capacity }));
	let skims = homes.length === 0 ? null : travelSkims(world);
	let siteDistrict = new Map(
		sites.map((site) => [site.building.id, districtOf(world, site.building)]),
	);
	let allocation = allocate(
		origins,
		destinations,
		(origin, destination) => {
			if (skims === null) return 0;
			let from = Number(origin.id);
			let to = siteDistrict.get(destination.id) ?? -1;
			if (from === to) return 0;
			let minutes = skims.minutes[from]?.[to] ?? Infinity;
			return Number.isFinite(minutes) ? minutes : null;
		},
		maxMinutes,
	);
	let unmet: Record<AccessShortfall, number> = { "no-reachable-provider": 0, full: 0 };
	for (let causes of Object.values(allocation.unmet)) {
		unmet["no-reachable-provider"] += causes["no-reachable-provider"] ?? 0;
		unmet.full += causes.full ?? 0;
	}
	let served = Object.values(allocation.served).reduce((sum, count) => sum + count, 0);
	let trips = allocation.flows.map((flow) => {
		let from = Number(flow.origin);
		let to = siteDistrict.get(flow.destination) ?? -1;
		let km = skims === null || from === to ? 0 : (skims.km[from]?.[to] ?? 0);
		return { count: flow.count, minutes: flow.cost, km: Number.isFinite(km) ? km : 0 };
	});
	return { served, byBuilding: allocation.served, unmet, trips };
}
