/**
 * How the slimes look, one for each variant.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SlimeSpecies } from "~/app/services/game/styles/slimes/species";

import type { StyleCreature } from "../look";

import { VARIANT_OF } from "./by-species";
import { slimeOf } from "./slime";

/** The slimes by species. */
export const SLIMES_CREATURES: Readonly<Record<SlimeSpecies, StyleCreature>> = {
	slime: slimeOf(1),
	"yellow-slime": slimeOf(1, VARIANT_OF["yellow-slime"]),
	"brown-slime": slimeOf(1, VARIANT_OF["brown-slime"]),
	"gray-slime": slimeOf(1, VARIANT_OF["gray-slime"]),
	"crystal-slime": { ...slimeOf(1, VARIANT_OF["crystal-slime"]), isBared: true },
	"sand-slime": slimeOf(1, VARIANT_OF["sand-slime"]),
	"olive-slime": { ...slimeOf(1, VARIANT_OF["olive-slime"]), hint: "swamp/olive-slime-hidden" },
	"striped-slime": slimeOf(1, VARIANT_OF["striped-slime"]),
	"wine-slime": slimeOf(1, VARIANT_OF["wine-slime"]),
	"indigo-slime": slimeOf(1, VARIANT_OF["indigo-slime"]),
	"rust-slime": { ...slimeOf(1, VARIANT_OF["rust-slime"]), isBared: true },
	"crimson-slime": slimeOf(1, VARIANT_OF["crimson-slime"]),
	"pink-slime": slimeOf(1, VARIANT_OF["pink-slime"]),
	"sky-slime": slimeOf(1, VARIANT_OF["sky-slime"]),
	"purple-slime": slimeOf(1, VARIANT_OF["purple-slime"]),
	"orange-slime": slimeOf(1, VARIANT_OF["orange-slime"]),
	"silk-slime": slimeOf(1, VARIANT_OF["silk-slime"]),
	"blue-slime": slimeOf(1, VARIANT_OF["blue-slime"]),
	"turquoise-slime": slimeOf(1, VARIANT_OF["turquoise-slime"]),
	"coral-slime": slimeOf(1, VARIANT_OF["coral-slime"]),
	"red-slime": slimeOf(1, VARIANT_OF["red-slime"]),
	"lava-slime": { ...slimeOf(1, VARIANT_OF["lava-slime"]), isBared: true },
	"bronze-slime": slimeOf(1, VARIANT_OF["bronze-slime"]),
	"white-slime": slimeOf(1, VARIANT_OF["white-slime"]),
	"clear-slime": { ...slimeOf(1, VARIANT_OF["clear-slime"]), hint: "crypt/clear-slime-hidden" },
	"silver-slime": slimeOf(1, VARIANT_OF["silver-slime"]),
	"black-slime": slimeOf(1, VARIANT_OF["black-slime"]),
	"shifting-slime": { ...slimeOf(1, VARIANT_OF["shifting-slime"]), phases: 3 },
	"golden-slime": slimeOf(1, VARIANT_OF["golden-slime"]),
};
