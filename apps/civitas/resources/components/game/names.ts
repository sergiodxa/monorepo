/**
 * Display names for catalog content in the player's language. Content keeps its English id in
 * saves and commands; the page looks its name up by that id, and shows the catalog's own name
 * for an entry no bundle names yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { BUILDING_TYPES } from "~/app/services/simulation/catalog";

import en from "../../locales/en";

import type { Locale } from "./language";

/** A building type id the bundles name. */
type NamedBuilding = keyof typeof en.buildings;

/** Whether the bundles name the building type `id`. */
function isNamedBuilding(id: string): id is NamedBuilding {
	return Object.hasOwn(en.buildings, id);
}

/** The name of building type `id` in `locale`'s language. */
export function buildingName(locale: Locale, id: string): string {
	if (isNamedBuilding(id)) return locale.t(`buildings.${id}`);
	return BUILDING_TYPES[id]?.name ?? id;
}
