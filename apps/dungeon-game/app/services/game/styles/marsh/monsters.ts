/**
 * The monsters of the Mushroom Marsh, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { MARSH_SPECIES } from "./species";

import { BURST_CAP } from "./burst-cap";
import { MARSH_WITCH } from "./marsh-witch";
import { TOAD } from "./toad";

/** What each monster of the style is. */
export const MARSH_MONSTERS = {
	"burst-cap": BURST_CAP,
	toad: TOAD,
	"marsh-witch": MARSH_WITCH,
} as const satisfies Record<(typeof MARSH_SPECIES)[number], Monster>;
