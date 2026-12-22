/**
 * The tool categories the HUD's rail opens, so the rail and its flyouts read one list. Networks
 * come from the engine's network list and services from catalog categories, so new content
 * appears with no change here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingCategory } from "~/app/services/simulation/catalog";
import type { NetworkListing } from "~/app/services/simulation/utility-networks";

import { coreContent } from "~/app/services/content/core";
import { networkListings } from "~/app/services/simulation/utility-networks";

import type { Tool } from "./tools";

import { PLACEABLE_TYPES, ZONE_TOOLS } from "./tools";

/** A rail button that opens a flyout of tools; its label lives in the bundles under `rail`. */
export type RailCategory = "land" | "zones" | "transport" | "networks" | "services";

/** The catalog categories the public services flyout lists. */
const SERVICE_CATEGORIES: ReadonlyArray<BuildingCategory> = ["education", "health", "park", "port"];

/**
 * Every network the engine models, in its solving order, with the placeable buildings that
 * produce it; a network with no producer yet still lists its lines.
 */
export function networkMenu(): NetworkListing[] {
	let placeable = new Set(PLACEABLE_TYPES.map((type) => type.id));
	return networkListings(coreContent()).map((listing) => ({
		...listing,
		producers: listing.producers.filter((id) => placeable.has(id)),
	}));
}

/** The rail's flyouts, top to bottom, each with the tools it lists in order. */
export const RAIL_CATEGORIES: ReadonlyArray<{ id: RailCategory; tools: Tool[] }> = [
	{ id: "land", tools: ["grade", "demolish", ...buildTools(["industrial"])] },
	{ id: "zones", tools: ZONE_TOOLS.map((zone): Tool => `zone:${zone.zone}`) },
	{ id: "transport", tools: ["road"] },
	{
		id: "networks",
		tools: networkMenu().flatMap((network) => network.producers.map((id): Tool => `build:${id}`)),
	},
	{ id: "services", tools: buildTools(SERVICE_CATEGORIES) },
];

/** The build tools for every placeable type in `categories`, in catalog order. */
function buildTools(categories: ReadonlyArray<BuildingCategory>): Tool[] {
	return PLACEABLE_TYPES.filter((type) => categories.includes(type.category)).map(
		(type): Tool => `build:${type.id}`,
	);
}

/** The flyout a tool lives in; the inspector, which has its own rail button, lives in none. */
export function categoryOf(tool: Tool): RailCategory | null {
	return RAIL_CATEGORIES.find((category) => category.tools.includes(tool))?.id ?? null;
}
