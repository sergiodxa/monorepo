/**
 * The street name lists by country. A city draws from its country's list, and a country without
 * one names its streets by number.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StreetNameList } from "./types";

import { STREET_NAMES_AR } from "./ar";

/** Every country's street names, by its lowercase ISO 3166-1 alpha-2 code. */
export const STREET_NAME_LISTS: Readonly<Record<string, StreetNameList>> = {
	ar: STREET_NAMES_AR,
};
