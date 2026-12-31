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
	"crystal-slime": { ...slimeOf(1, VARIANTS["crystal-slime"]), isBared: true },
	"sand-slime": slimeOf(1, VARIANTS["sand-slime"]),
	"olive-slime": { ...slimeOf(1, VARIANTS["olive-slime"]), hint: "swamp/olive-slime-hidden" },
	"striped-slime": slimeOf(1, VARIANTS["striped-slime"]),
	"wine-slime": slimeOf(1, VARIANTS["wine-slime"]),
	"indigo-slime": slimeOf(1, VARIANTS["indigo-slime"]),
	"rust-slime": { ...slimeOf(1, VARIANTS["rust-slime"]), isBared: true },
	"crimson-slime": slimeOf(1, VARIANTS["crimson-slime"]),
	"pink-slime": slimeOf(1, VARIANTS["pink-slime"]),
	"sky-slime": slimeOf(1, VARIANTS["sky-slime"]),
	"purple-slime": slimeOf(1, VARIANTS["purple-slime"]),
	"orange-slime": slimeOf(1, VARIANTS["orange-slime"]),
	"silk-slime": slimeOf(1, VARIANTS["silk-slime"]),
	"blue-slime": slimeOf(1, VARIANTS["blue-slime"]),
	"turquoise-slime": slimeOf(1, VARIANTS["turquoise-slime"]),
	"coral-slime": slimeOf(1, VARIANTS["coral-slime"]),
	"red-slime": slimeOf(1, VARIANTS["red-slime"]),
	"lava-slime": { ...slimeOf(1, VARIANTS["lava-slime"]), isBared: true },
	"bronze-slime": slimeOf(1, VARIANTS["bronze-slime"]),
	"white-slime": slimeOf(1, VARIANTS["white-slime"]),
	"clear-slime": { ...slimeOf(1, VARIANTS["clear-slime"]), hint: "crypt/clear-slime-hidden" },
	"silver-slime": slimeOf(1, VARIANTS["silver-slime"]),
	"black-slime": slimeOf(1, VARIANTS["black-slime"]),
	"shifting-slime": { ...slimeOf(1, VARIANTS["shifting-slime"]), phases: 3 },
	"golden-slime": slimeOf(1, VARIANTS["golden-slime"]),
};
