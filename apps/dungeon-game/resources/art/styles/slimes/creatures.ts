/**
 * How the slimes look, one for each variant.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SlimeSpecies } from "~/app/services/game/styles/slimes/species";

import type { StyleCreature } from "../look";

import { slimeOf } from "./slime";
import { VARIANTS } from "./variants";

/** The slimes by species. */
export const SLIMES_CREATURES: Readonly<Record<SlimeSpecies, StyleCreature>> = {
	slime: slimeOf(1),
	"yellow-slime": slimeOf(1, VARIANTS["yellow-slime"]),
	"brown-slime": slimeOf(1, VARIANTS["brown-slime"]),
	"gray-slime": slimeOf(1, VARIANTS["gray-slime"]),
	"crystal-slime": slimeOf(1, VARIANTS["crystal-slime"]),
	"sand-slime": slimeOf(1, VARIANTS["sand-slime"]),
	"golden-slime": slimeOf(1, VARIANTS["golden-slime"]),
};
