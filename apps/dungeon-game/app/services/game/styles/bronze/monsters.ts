/**
 * The monsters of the City of Bronze, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { BRONZE_SPECIES } from "./species";

import { AUTOMATON } from "./automaton";
import { BRONZE_HOUND } from "./bronze-hound";
import { BRONZE_OWL } from "./bronze-owl";

/** What each monster of the style is. */
export const BRONZE_MONSTERS = {
	"bronze-hound": BRONZE_HOUND,
	automaton: AUTOMATON,
	"bronze-owl": BRONZE_OWL,
} as const satisfies Record<(typeof BRONZE_SPECIES)[number], Monster>;
