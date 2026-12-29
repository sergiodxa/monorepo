/**
 * How the monsters of the Oni Mountain look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MOUNTAIN_SPECIES } from "~/app/services/game/styles/mountain/species";

import type { StyleCreature } from "../look";

import { ONI } from "./oni";
import { TROLL } from "./troll";
import { TWO_TAILED_CAT } from "./two-tailed-cat";
import { WENDIGO } from "./wendigo";
import { WEREWOLF } from "./werewolf";

/** The monsters by species. */
export const MOUNTAIN_CREATURES = {
	oni: ONI,
	werewolf: { ...WEREWOLF, poses: { "werewolf-howl": "signal" } },
	"two-tailed-cat": TWO_TAILED_CAT,
	wendigo: WENDIGO,
	troll: TROLL,
} as const satisfies Record<(typeof MOUNTAIN_SPECIES)[number], StyleCreature>;
