/**
 * Every page the engine asks for: one for each building, policy, group of settings and technology, by its
 * address. Something new in the engine is here at once, and the checker asks for its text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryOf } from "./entry";

import { BUILDING_ENTRIES } from "./buildings";
import { POLICY_ENTRIES } from "./policies";
import { SETTING_ENTRIES } from "./settings";
import { TECHNOLOGY_ENTRIES } from "./technologies";

/** The entry of each page, by its address. */
export const CATALOG: ReadonlyMap<string, EntryOf> = new Map([
	...BUILDING_ENTRIES,
	...POLICY_ENTRIES,
	...SETTING_ENTRIES,
	...TECHNOLOGY_ENTRIES,
]);

/** The address of every page the engine asks for. */
export function catalogSlugs(): string[] {
	return [...CATALOG.keys()];
}
