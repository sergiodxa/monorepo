/**
 * The monsters that came with the Wild Garden, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { GARDEN_SPECIES } from "./species";

import { BOAR } from "./boar";
import { CACTUS } from "./cactus";
import { MANDRAKE } from "./mandrake";
import { SNAP_PLANT } from "./snap-plant";

/** What each monster of the style is. */
export const GARDEN_MONSTERS = {
	"snap-plant": SNAP_PLANT,
	mandrake: MANDRAKE,
	cactus: CACTUS,
	boar: BOAR,
} as const satisfies Record<(typeof GARDEN_SPECIES)[number], Monster>;
