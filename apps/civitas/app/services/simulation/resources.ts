/**
 * Natural resources as finite deposits: a catalog of resources and the deposits a scenario places
 * under the map, each an integer stock that extraction draws down until it is gone. A deposit
 * stays hidden from every actor until a survey reveals it, unless the game reveals them all.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Rect } from "./geometry";
import type { GameSettings } from "./settings";

import { rectsOverlap } from "./geometry";

/** A resource the world holds in deposits. */
export interface Resource {
	id: string;
	name: string;
	/** The unit stocks and extraction count in. */
	unit: "t" | "m3";
	/** Price the external market pays per unit, in currency units. */
	price: number;
	/** Cost of extracting one unit at the reference depth, in currency units. */
	extractionCost: number;
	/** Extra extraction cost per unit for each metre the deposit lies below 10 m. */
	depthCost: number;
}

/** A finite stock under the map, as the save holds it. */
export interface Deposit {
	id: string;
	/** An id in `RESOURCES`. */
	resource: string;
	/** Tiles it lies under. */
	extent: Rect[];
	/** Metres below the surface of its top. */
	depth: number;
	/** What remains, in the resource's unit, always a whole number. */
	remaining: number;
	/** Quality in the resource's own terms: a share of usable material. */
	grade: number;
	/** Whether a survey has found it. */
	surveyed: boolean;
}

/** How a game reveals resources, its `resourceDiscovery` setting. */
export type ResourceDiscovery = GameSettings["resourceDiscovery"];

/** The setting a new game starts with: deposits stay hidden until surveyed. */
export const DEFAULT_RESOURCE_DISCOVERY: ResourceDiscovery = "survey";

/** What a survey costs per hectare of ground it covers, in currency units. */
export const SURVEY_PRICE_PER_HECTARE = 1_500;

/** Depth below which extraction starts to cost more, metres. */
export const REFERENCE_DEPTH = 10;

/**
 * The building and energy resources a pampa city can find. Prices and costs are illustrative,
 * in the game's currency units.
 */
export const RESOURCES: Readonly<Record<string, Resource>> = {
	sand: { id: "sand", name: "Sand", unit: "m3", price: 18, extractionCost: 9, depthCost: 0.4 },
	gravel: {
		id: "gravel",
		name: "Gravel",
		unit: "m3",
		price: 24,
		extractionCost: 12,
		depthCost: 0.5,
	},
	clay: { id: "clay", name: "Brick clay", unit: "t", price: 14, extractionCost: 6, depthCost: 0.3 },
	tosca: { id: "tosca", name: "Tosca", unit: "t", price: 10, extractionCost: 5, depthCost: 0.3 },
	limestone: {
		id: "limestone",
		name: "Limestone",
		unit: "t",
		price: 22,
		extractionCost: 10,
		depthCost: 0.4,
	},
	oil: {
		id: "oil",
		name: "Crude oil",
		unit: "m3",
		price: 420,
		extractionCost: 180,
		depthCost: 0.05,
	},
	gas: {
		id: "gas",
		name: "Natural gas",
		unit: "m3",
		price: 0.2,
		extractionCost: 0.08,
		depthCost: 0.00002,
	},
	coal: { id: "coal", name: "Coal", unit: "t", price: 90, extractionCost: 50, depthCost: 0.1 },
};

/** What one extraction took and the deposit it left. */
export interface Extraction {
	deposit: Deposit;
	taken: number;
	/** `deposit-exhausted` once nothing remains; extraction then takes nothing. */
	cause?: "deposit-exhausted";
}

/**
 * Takes up to `perDay` × `days` whole units from a deposit, never more than remains. The taken
 * amount and the remainder always add up to what the deposit held.
 */
export function extract(deposit: Deposit, perDay: number, days: number): Extraction {
	let wanted = Math.max(0, Math.floor(perDay * days));
	let taken = Math.min(deposit.remaining, wanted);
	let remaining = deposit.remaining - taken;
	let next = { ...deposit, remaining };
	if (remaining === 0) return { deposit: next, taken, cause: "deposit-exhausted" };
	return { deposit: next, taken };
}

/** The cost of extracting one unit from a deposit, rising with its depth below the reference. */
export function unitCost(resource: Resource, deposit: Deposit): number {
	return (
		resource.extractionCost + resource.depthCost * Math.max(0, deposit.depth - REFERENCE_DEPTH)
	);
}

/** Deposits lying under any tile of `rect`, in the order given. */
export function depositsUnder(deposits: ReadonlyArray<Deposit>, rect: Rect): Deposit[] {
	return deposits.filter((deposit) => deposit.extent.some((part) => rectsOverlap(part, rect)));
}

/** Deposits actors can see: surveyed ones, or all of them when the game reveals resources. */
export function visibleDeposits(
	deposits: ReadonlyArray<Deposit>,
	discovery: ResourceDiscovery,
): Deposit[] {
	return discovery === "revealed" ? [...deposits] : deposits.filter((deposit) => deposit.surveyed);
}

/** Marks every deposit under `rect` surveyed, leaving the others as they were. */
export function survey(deposits: ReadonlyArray<Deposit>, rect: Rect): Deposit[] {
	return deposits.map((deposit) =>
		deposit.extent.some((part) => rectsOverlap(part, rect))
			? { ...deposit, surveyed: true }
			: deposit,
	);
}

/**
 * A deposit as scenario data, placed by shares of the map so the same scenario fits any map size:
 * its rectangle's corner and size as shares of the width and height, and its stock per tile.
 */
export interface DepositProfile {
	id: string;
	resource: string;
	/** West edge, north edge, width and height as shares of the map's width and height. */
	share: { x: number; y: number; width: number; height: number };
	depth: number;
	/** Stock per tile of its extent, in the resource's unit. */
	perTile: number;
	grade: number;
	surveyed: boolean;
}

/**
 * The default map's deposits: estuary sand under the sea band along the east edge, about 1,500 m³
 * a tile within a dredger's reach and known from the start, and tosca and brick clay under parts
 * of the plateau, waiting for a survey. Illustrative stocks.
 */
export const BUENOS_AIRES_DEPOSITS: ReadonlyArray<DepositProfile> = [
	{
		id: "dep-estuary-sand",
		resource: "sand",
		share: { x: 0.9, y: 0, width: 0.1, height: 1 },
		depth: 2,
		perTile: 1500,
		grade: 0.9,
		surveyed: true,
	},
	{
		id: "dep-plateau-tosca",
		resource: "tosca",
		share: { x: 0.1, y: 0.55, width: 0.25, height: 0.3 },
		depth: 6,
		perTile: 4000,
		grade: 0.7,
		surveyed: false,
	},
	{
		id: "dep-plateau-clay",
		resource: "clay",
		share: { x: 0.4, y: 0.1, width: 0.15, height: 0.2 },
		depth: 1,
		perTile: 2500,
		grade: 0.8,
		surveyed: false,
	},
];

/** The deposits a profile list places under a map of `width` × `height` tiles. */
export function depositsFor(
	profiles: ReadonlyArray<DepositProfile>,
	width: number,
	height: number,
): Deposit[] {
	return profiles.map((profile) => {
		let rect = {
			x: Math.floor(profile.share.x * width),
			y: Math.floor(profile.share.y * height),
			width: Math.max(1, Math.floor(profile.share.width * width)),
			height: Math.max(1, Math.floor(profile.share.height * height)),
		};
		return {
			id: profile.id,
			resource: profile.resource,
			extent: [rect],
			depth: profile.depth,
			remaining: rect.width * rect.height * profile.perTile,
			grade: profile.grade,
			surveyed: profile.surveyed,
		};
	});
}
