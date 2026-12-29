/**
 * How the elementals that fight on their own look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ELEMENTALS_SPECIES } from "~/app/services/game/styles/elementals/species";

import type { StyleCreature } from "../look";

import { WILD_AIR } from "./wild-air";
import { WILD_EARTH } from "./wild-earth";
import { WILD_FIRE } from "./wild-fire";
import { WILD_ICE } from "./wild-ice";
import { WILD_LIGHT } from "./wild-light";
import { WILD_SHADOW } from "./wild-shadow";
import { WILD_THUNDER } from "./wild-thunder";
import { WILD_WATER } from "./wild-water";

/** The monsters by species. */
export const ELEMENTALS_CREATURES = {
	"wild-shadow": { ...WILD_SHADOW, hint: "elementals/shadow-hidden" },
	"wild-earth": WILD_EARTH,
	"wild-light": WILD_LIGHT,
	"wild-air": WILD_AIR,
	"wild-water": WILD_WATER,
	"wild-fire": WILD_FIRE,
	"wild-thunder": WILD_THUNDER,
	"wild-ice": WILD_ICE,
} as const satisfies Record<(typeof ELEMENTALS_SPECIES)[number], StyleCreature>;
