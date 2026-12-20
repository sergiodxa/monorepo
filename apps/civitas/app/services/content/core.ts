/**
 * The core pack: the building types and scenarios the game ships with, assembled from the
 * TypeScript catalogs as one content pack. Every other pack builds on it, and a test holds it to
 * the same schema an imported pack meets, so the built-in content is ordinary content.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import { BUILDING_TYPES } from "~/app/services/simulation/catalog";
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
	let scenarios: Record<string, ScenarioData> = { argentina: structuredClone(ARGENTINA) };
	return {
		id: "core",
		version: CORE_VERSION,
		format: PACK_FORMAT,
		name: "Civitas",
		buildings,
		scenarios,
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
