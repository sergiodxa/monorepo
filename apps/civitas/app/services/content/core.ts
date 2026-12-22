/**
 * The core pack: the building types and scenarios the game ships with, assembled from the
 * TypeScript catalogs as one content pack. Every other pack builds on it, and a test holds it to
 * the same schema an imported pack meets, so the built-in content is ordinary content.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { DensityTier } from "~/app/services/simulation/catalog";

import { BUILDING_TYPES, DENSITIES } from "~/app/services/simulation/catalog";
import { GENERATORS } from "~/app/services/simulation/opening-schema";
import { ARGENTINA } from "~/app/services/simulation/scenario";

import type { ContentSet } from "./load";
import type { BuildingTypeData, ContentPack, ScenarioData } from "./schema";

import { loadContent } from "./load";
import { PACK_FORMAT } from "./schema";

/** The core pack's version; a change to its content that alters results bumps the minor. */
export const CORE_VERSION = "1.0.0";

/** The core pack, as plain JSON-ready data. */
export function corePack(): ContentPack {
	let buildings: Record<string, BuildingTypeData> = {};
	for (let [id, type] of Object.entries(BUILDING_TYPES)) {
		let { zones, requires, ...rest } = structuredClone(type);
		buildings[id] = {
			...rest,
			...(zones === undefined ? {} : { zones: [...zones] }),
			...(requires === undefined ? {} : { requires: [...requires] }),
		};
	}
	let scenarios: Record<string, ScenarioData> = {
		argentina: structuredClone(ARGENTINA),
		[DEVELOPED_BUENOS_AIRES]: developedBuenosAires(),
	};
	return {
		id: "core",
		version: CORE_VERSION,
		format: PACK_FORMAT,
		name: "Civitas",
		buildings,
		scenarios,
		densities: structuredClone([...DENSITIES]) as DensityTier[],
	};
}

/** The developed Buenos Aires start's id in the core content. */
export const DEVELOPED_BUENOS_AIRES = "buenos-aires";

/**
 * Argentina with Buenos Aires already standing: the grid town, two years of growth before the
 * player takes over, and a treasury of two million. Its residents arrive during the warmup, so
 * every one of them has a home and a history in the ledger.
 */
function developedBuenosAires(): ScenarioData {
	return {
		...structuredClone(ARGENTINA),
		name: "Buenos Aires, developed",
		opening: [
			{
				type: "generate",
				generator: "grid-town",
				version: GENERATORS["grid-town"].version,
				services: true,
			},
		],
		balances: { "g-ar-caba": 2_000_000 },
		warmupMonths: 24,
	};
}

/** The loaded core set, built on first use and shared: a content set is frozen. */
const CORE_CONTENT: { set?: ContentSet } = {};

/**
 * The content of a world with no other packs. Core always loads, as its tests hold, so a
 * failure here is a broken build and is raised at once.
 */
export function coreContent(): ContentSet {
	if (CORE_CONTENT.set !== undefined) return CORE_CONTENT.set;
	let loaded = loadContent([corePack()]);
	if (isFailure(loaded)) throw loaded.error;
	CORE_CONTENT.set = loaded.data;
	return loaded.data;
}
