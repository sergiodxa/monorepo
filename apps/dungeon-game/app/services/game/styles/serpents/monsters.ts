/**
 * The monsters that came with the Temple of Serpents, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { SERPENTS_SPECIES } from "./species";

import { BASILISK } from "./basilisk";
import { GORGON } from "./gorgon";
import { LAMIA } from "./lamia";

/** What each monster of the style is. */
export const SERPENTS_MONSTERS = {
	lamia: LAMIA,
	basilisk: BASILISK,
	gorgon: GORGON,
} as const satisfies Record<(typeof SERPENTS_SPECIES)[number], Monster>;
