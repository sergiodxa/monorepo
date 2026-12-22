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
 * reach, so a city keeps its service through the day its census first runs. A caller reaching
 * several services the same day passes `residents` from one `homeDistricts`.
 */
export function reach(
	world: World,
	demand: number,
	sites: ReadonlyArray<Site>,
	maxMinutes: number,
	residents: ReadonlyMap<number, number> = homeDistricts(world),
): Reach {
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
		skims === null
			? candidatePairs(origins, destinations, () => 0, maxMinutes)
			: pairsByDistrict(
					skims,
					homes,
					sites.map((site) => siteDistrict.get(site.building.id) ?? -1),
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

/**
 * The pairs `candidatePairs` gives for home districts `homes` and sites in `siteDistricts`, priced
 * once per pair of districts: every site in a district is as far as its district, so the groups
 * are sorted instead of each site. Groups are made in home order, then first-site order, so a
 * stable sort by cost alone gives `candidatePairs`'s order; ties within one home are merged.
 */
export function pairsByDistrict(
	skims: TravelSkims,
	homes: ReadonlyArray<number>,
	siteDistricts: ReadonlyArray<number>,
	maxMinutes: number,
): CandidatePairs {
	let members = new Map<number, number[]>();
	for (let index = 0; index < siteDistricts.length; index++) {
		let district = siteDistricts[index] ?? -1;
		let list = members.get(district);
		if (list === undefined) members.set(district, [index]);
		else list.push(index);
	}
	let groups = [...members.values()];
	let districts = new Int32Array(members.size);
	let at = 0;
	for (let district of members.keys()) districts[at++] = district;
	let { costs, origins, found, order, reachable } = districtOrder(
		skims,
		homes,
		districts,
		maxMinutes,
	);
	let total = 0;
	for (let index = 0; index < found.length; index++)
		total += groups[found[index] ?? 0]?.length ?? 0;
	let pairs: CandidatePairs = {
		origins: new Int32Array(total),
		destinations: new Int32Array(total),
		costs: new Float64Array(total),
		reachable: [...reachable],
	};
	at = 0;
	for (let start = 0; start < order.length;) {
		let first = order[start] ?? 0;
		let end = start + 1;
		while (
			end < order.length &&
			costs[order[end] ?? 0] === costs[first] &&
			origins[order[end] ?? 0] === origins[first]
		)
			end++;
		let tied =
			end - start === 1
				? (groups[found[first] ?? 0] ?? [])
				: tiedSites(order, start, end, found, groups);
		let origin = origins[first] ?? 0;
		let cost = costs[first] ?? 0;
		for (let index = 0; index < tied.length; index++) {
			pairs.origins[at] = origin;
			pairs.destinations[at] = tied[index] ?? 0;
			pairs.costs[at] = cost;
			at++;
		}
		start = end;
	}
	return pairs;
}

/** Each district pair within reach, priced, and their order by cost, home and first site. */
interface DistrictOrder {
	costs: Float64Array;
	origins: Int32Array;
	found: Int32Array;
	order: Uint32Array;
	reachable: ReadonlyArray<boolean>;
}

/** The district pairs from `homes` to `groupDistricts` within `maxMinutes`, cheapest first. */
function districtOrder(
	skims: TravelSkims,
	homes: ReadonlyArray<number>,
	groupDistricts: Int32Array,
	maxMinutes: number,
): DistrictOrder {
	let most = homes.length * groupDistricts.length;
	let costs = new Float64Array(most);
	let origins = new Int32Array(most);
	let found = new Int32Array(most);
	let count = 0;
	let reachable = homes.map(() => false);
	for (let o = 0; o < homes.length; o++) {
		let from = homes[o] ?? -1;
		let row = skims.minutes[from] ?? [];
		for (let g = 0; g < groupDistricts.length; g++) {
			let to = groupDistricts[g] ?? -1;
			let minutes = from === to ? 0 : (row[to] ?? Infinity);
			if (!(minutes <= maxMinutes)) continue;
			costs[count] = minutes;
			origins[count] = o;
			found[count] = g;
			count++;
			reachable[o] = true;
		}
	}
	costs = costs.subarray(0, count);
	return {
		costs,
		origins: origins.subarray(0, count),
		found: found.subarray(0, count),
		order: orderByCost(costs),
		reachable,
	};
}

/** The radix passes over a cost's two 32-bit words, low word first: word and first bit. */
const RADIX_PASSES: ReadonlyArray<readonly [number, number]> = [
	[0, 0],
	[0, 11],
	[0, 22],
	[1, 0],
	[1, 11],
	[1, 22],
];

/**
 * Indices of `costs` in ascending order, equal costs in index order: a least-significant-digit
 * radix sort over each cost's bits, whose order matches the order of non-negative numbers.
 */
function orderByCost(costs: Float64Array): Uint32Array {
	let words = new Uint32Array(costs.buffer, costs.byteOffset, costs.length * 2);
	let order = new Uint32Array(costs.length);
	for (let index = 0; index < order.length; index++) order[index] = index;
	let next = new Uint32Array(costs.length);
	let counts = new Uint32Array(2048);
	let length = costs.length;
	for (let [word, bits] of RADIX_PASSES) {
		counts.fill(0);
		for (let at = 0; at < length; at++) {
			let digit = ((words[(order[at] ?? 0) * 2 + word] ?? 0) >>> bits) & 2047;
			counts[digit] = (counts[digit] ?? 0) + 1;
		}
		if (counts.includes(length)) continue;
		let sum = 0;
		for (let digit = 0; digit < counts.length; digit++) {
			let count = counts[digit] ?? 0;
			counts[digit] = sum;
			sum += count;
		}
		for (let at = 0; at < length; at++) {
			let index = order[at] ?? 0;
			let digit = ((words[index * 2 + word] ?? 0) >>> bits) & 2047;
			let to = counts[digit] ?? 0;
			next[to] = index;
			counts[digit] = to + 1;
		}
		[order, next] = [next, order];
	}
	return order;
}

/** The sites of every group in `order[start..end)`, one home at one cost, in site order. */
function tiedSites(
	order: Uint32Array,
	start: number,
	end: number,
	found: Int32Array,
	groups: ReadonlyArray<ReadonlyArray<number>>,
): number[] {
	let sites: number[] = [];
	for (let index = start; index < end; index++)
		sites.push(...(groups[found[order[index] ?? 0] ?? 0] ?? []));
	return sites.sort((a, b) => a - b);
}

/** Pair sets kept per set of skims: one per service and time limit, with room for a change. */
const PAIR_SETS_KEPT = 8;
