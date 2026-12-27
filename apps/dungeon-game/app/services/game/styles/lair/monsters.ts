/**
 * The monsters of the Wolf's Lair, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { LAIR_SPECIES } from "./species";

import { BERSERKER } from "./berserker";
import { ICE_GIANT } from "./ice-giant";
import { RAVEN } from "./raven";

/** What each monster of the style is. */
export const LAIR_MONSTERS = {
	berserker: BERSERKER,
	"ice-giant": ICE_GIANT,
	raven: RAVEN,
} as const satisfies Record<(typeof LAIR_SPECIES)[number], Monster>;
