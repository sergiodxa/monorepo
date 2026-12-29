/**
 * The monsters that came with the Oni Mountain, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { MOUNTAIN_SPECIES } from "./species";

import { ONI } from "./oni";
import { TROLL } from "./troll";
import { TWO_TAILED_CAT } from "./two-tailed-cat";
import { WENDIGO } from "./wendigo";
import { WEREWOLF } from "./werewolf";

/** What each monster of the style is. */
export const MOUNTAIN_MONSTERS = {
	oni: ONI,
	werewolf: WEREWOLF,
	"two-tailed-cat": TWO_TAILED_CAT,
	wendigo: WENDIGO,
	troll: TROLL,
} as const satisfies Record<(typeof MOUNTAIN_SPECIES)[number], Monster>;
