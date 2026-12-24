/**
 * The families the pages of the wiki belong to, one for each folder of texts. A family is also a category,
 * named in English on every page, and the list a reader finds beside each of its pages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingCategory } from "~/app/services/simulation/catalog";

/** The category of the pages of each folder. */
export const FAMILIES = {
	guides: "Guides",
	buildings: "Buildings",
	city: "City",
	services: "Services",
	transport: "Transport",
	environment: "Environment",
	people: "People",
	economy: "Economy",
	government: "Government",
	policies: "Policies",
	technology: "Technology",
	settings: "Settings",
} as const;

/** One of those families. */
export type FamilyId = keyof typeof FAMILIES;

/** The category of the buildings of each kind, beside that of every building. */
export const BUILDING_CATEGORIES: Readonly<Record<BuildingCategory, string>> = {
	residential: "Homes",
	commercial: "Shops and offices",
	mixed: "Mixed-use buildings",
	industrial: "Industry",
	education: "Schools and universities",
	health: "Health buildings",
	power: "Power plants",
	water: "Water and sewage works",
	waste: "Waste buildings",
	park: "Parks",
	port: "Ports",
	transport: "Depots",
};

/** What names a category in the words of the wiki. */
export type CategoryId = FamilyId | `building-${BuildingCategory}`;

/** The name every category has on the pages, by its id. */
export const CATEGORIES = {
	...FAMILIES,
	...Object.fromEntries(
		Object.entries(BUILDING_CATEGORIES).map(([id, name]) => [`building-${id}`, name]),
	),
} as Readonly<Record<CategoryId, string>>;
