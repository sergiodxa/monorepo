/**
 * How each slime differs from the green one, by species, for whoever draws a slime of any kind and size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SlimeSpecies } from "~/app/services/game/styles/slimes/species";

import type { Variant } from "./slime";

import { MORE_VARIANTS } from "./more-variants";
import { VARIANTS } from "./variants";

/** The variant of every species but the common one. */
export const VARIANT_OF: Readonly<Record<Exclude<SlimeSpecies, "slime">, Variant>> = {
	...VARIANTS,
	"olive-slime": MORE_VARIANTS.swamp,
	"striped-slime": MORE_VARIANTS.serpents,
	"rust-slime": MORE_VARIANTS.fortress,
	"crimson-slime": MORE_VARIANTS.gate,
	"pink-slime": MORE_VARIANTS.garden,
	"sky-slime": MORE_VARIANTS.aerie,
	"purple-slime": MORE_VARIANTS.forest,
	"orange-slime": MORE_VARIANTS.marsh,
	"silk-slime": MORE_VARIANTS.loom,
	"blue-slime": MORE_VARIANTS.ruins,
	"turquoise-slime": MORE_VARIANTS.temple,
	"coral-slime": MORE_VARIANTS.reef,
	"red-slime": MORE_VARIANTS.forge,
	"lava-slime": MORE_VARIANTS.rivers,
	"bronze-slime": MORE_VARIANTS.bronze,
	"white-slime": MORE_VARIANTS.frozen,
	"clear-slime": MORE_VARIANTS.crypt,
	"silver-slime": MORE_VARIANTS.lair,
	"black-slime": MORE_VARIANTS.abyss,
	"shifting-slime": MORE_VARIANTS.dragons,
};
