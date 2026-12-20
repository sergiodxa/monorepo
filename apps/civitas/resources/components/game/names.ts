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

/**
 * Whether the English bundle holds a message at the dotted path `key`; the Spanish bundle has the
 * same keys, which a test holds. For keys built from engine data, such as ids and option values.
 */
export function hasMessage(key: string): boolean {
	let node: unknown = en;
	for (let segment of key.split(".")) {
		if (typeof node !== "object" || node === null || !Object.hasOwn(node, segment)) return false;
		node = (node as Record<string, unknown>)[segment];
	}
	return typeof node === "string";
}

/**
 * The message at `key`, for a key built from engine data such as a setting or option id, or
 * `fallback` while no bundle writes it, so new engine content shows before it is translated.
 */
export function messageOr(locale: Locale, key: string, fallback: string): string {
	if (!hasMessage(key)) return fallback;
	let translate = locale.t as (key: string) => string;
	return translate(key);
}

/** The name of building type `id` in `locale`'s language. */
export function buildingName(locale: Locale, id: string): string {
	if (isNamedBuilding(id)) return locale.t(`buildings.${id}`);
	return BUILDING_TYPES[id]?.name ?? id;
}
