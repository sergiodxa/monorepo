/**
 * Who reaches which school or clinic: demand starts in the districts where residents live and
 * travels over the road network's district travel times to sites within a time limit, nearest
 * first, so a city served by distant or full buildings leaves people unserved, and says why.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AccessShortfall, CandidatePairs } from "./access";
import type { Building } from "./types";
import type { World } from "./world";
import type { TravelSkims } from "./zones";

import { allocateAlong, candidatePairs } from "./access";
import { MONTH } from "./calendar";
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
	let residents = homeDistricts(world);
	let homes = [...residents.keys()];
	let shares =
		homes.length === 0
			? [demand]
			: splitByProfile(
					demand,
					homes.map((d) => residents.get(d) ?? 0),
				);
	let origins = shares.map((count, index) => ({ id: String(homes[index] ?? -1), demand: count }));
	let destinations = sites.map((site) => ({ id: site.building.id, capacity: site.capacity }));
	let skims = homes.length === 0 ? null : serviceSkims(world);
	let siteDistrict = new Map(
		sites.map((site) => [site.building.id, districtOf(world, site.building)]),
	);
	let pairs = pairsFor(skims, homes, sites, siteDistrict, maxMinutes, () =>
		candidatePairs(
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
		),
	);
	let allocation = allocateAlong(origins, destinations, pairs);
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

/**
 * Residents in each district with homes, in district order, empty districts included while anyone
 * lives in the city: pairs priced from them stay cached as families move into empty homes, and
 * the empty ones carry no demand. No districts while nobody is housed.
 */
export function homeDistricts(world: World): Map<number, number> {
	let residents = new Map<number, number>();
	let housed = false;
	for (let building of world.buildings()) {
		let dwellings = world.content.buildings[building.type]?.capabilities.housing ?? 0;
		if (building.residents === 0 && dwellings === 0) continue;
		let district = districtOf(world, building);
		residents.set(district, (residents.get(district) ?? 0) + building.residents);
		housed ||= building.residents > 0;
	}
	if (!housed) return new Map();
	return new Map([...residents.entries()].sort(([a], [b]) => a - b));
}

/** Each world's travel times for services, with the road network and month they were measured in. */
const SERVICE_SKIMS = new WeakMap<World, { network: object; month: number; skims: TravelSkims }>();

/**
 * Travel times for trips to schools and clinics: measured again when the road network changes
 * and at least once a month, so a day's congestion reaches services within the month and a large
 * city measures every district's routes about once a month.
 */
function serviceSkims(world: World): TravelSkims {
	let network = world.network();
	let month = Math.floor(world.data.time / MONTH);
	let cached = SERVICE_SKIMS.get(world);
	if (cached !== undefined && cached.network === network && cached.month === month)
		return cached.skims;
	let skims = travelSkims(world);
	SERVICE_SKIMS.set(world, { network, month, skims });
	return skims;
}

/**
 * Candidate pairs by travel skims, then by the districts of homes and sites and the time limit:
 * the pairs depend on nothing else, so they are priced and sorted again only when one changes.
 */
const PAIRS = new WeakMap<object, Map<string, CandidatePairs>>();

/** The cached pairs for these homes, sites and limit under `skims`, or `build`'s fresh ones. */
function pairsFor(
	skims: TravelSkims | null,
	homes: ReadonlyArray<number>,
	sites: ReadonlyArray<Site>,
	siteDistrict: ReadonlyMap<string, number>,
	maxMinutes: number,
	build: () => CandidatePairs,
): CandidatePairs {
	if (skims === null) return build();
	let key = `${maxMinutes}|${homes.join(",")}|${sites.map((site) => siteDistrict.get(site.building.id)).join(",")}`;
	let cache = PAIRS.get(skims) ?? new Map<string, CandidatePairs>();
	PAIRS.set(skims, cache);
	let cached = cache.get(key);
	if (cached !== undefined) return cached;
	if (cache.size >= PAIR_SETS_KEPT) cache.clear();
	let pairs = build();
	cache.set(key, pairs);
	return pairs;
}

/** Pair sets kept per set of skims: one per service and time limit, with room for a change. */
const PAIR_SETS_KEPT = 8;
