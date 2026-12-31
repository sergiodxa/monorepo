/**
 * The variants of the slime: the same jelly in the color of the place it lives in, with a sign of its power that reads
 * without the color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SlimeSpecies } from "~/app/services/game/styles/slimes/species";

import type { Variant } from "./slime";

import { blackSlime } from "./variants/black-slime";
import { blueSlime } from "./variants/blue-slime";
import { bronzeSlime } from "./variants/bronze-slime";
import { brownSlime } from "./variants/brown-slime";
import { clearSlime } from "./variants/clear-slime";
import { coralSlime } from "./variants/coral-slime";
import { crimsonSlime } from "./variants/crimson-slime";
import { crystalSlime } from "./variants/crystal-slime";
import { goldenSlime } from "./variants/golden-slime";
import { graySlime } from "./variants/gray-slime";
import { indigoSlime } from "./variants/indigo-slime";
import { lavaSlime } from "./variants/lava-slime";
import { oliveSlime } from "./variants/olive-slime";
import { orangeSlime } from "./variants/orange-slime";
import { pinkSlime } from "./variants/pink-slime";
import { purpleSlime } from "./variants/purple-slime";
import { redSlime } from "./variants/red-slime";
import { rustSlime } from "./variants/rust-slime";
import { sandSlime } from "./variants/sand-slime";
import { shiftingSlime } from "./variants/shifting-slime";
import { silkSlime } from "./variants/silk-slime";
import { silverSlime } from "./variants/silver-slime";
import { skySlime } from "./variants/sky-slime";
import { stripedSlime } from "./variants/striped-slime";
import { turquoiseSlime } from "./variants/turquoise-slime";
import { whiteSlime } from "./variants/white-slime";
import { wineSlime } from "./variants/wine-slime";
import { yellowSlime } from "./variants/yellow-slime";

/** The variant of every species but the common one. */
export const VARIANTS = {
	"yellow-slime": yellowSlime,
	"brown-slime": brownSlime,
	"gray-slime": graySlime,
	"crystal-slime": crystalSlime,
	"sand-slime": sandSlime,
	"wine-slime": wineSlime,
	"indigo-slime": indigoSlime,
	"golden-slime": goldenSlime,
	"purple-slime": purpleSlime,
	"pink-slime": pinkSlime,
	"orange-slime": orangeSlime,
	"sky-slime": skySlime,
	"silk-slime": silkSlime,
	"blue-slime": blueSlime,
	"olive-slime": oliveSlime,
	"turquoise-slime": turquoiseSlime,
	"striped-slime": stripedSlime,
	"coral-slime": coralSlime,
	"red-slime": redSlime,
	"rust-slime": rustSlime,
	"lava-slime": lavaSlime,
	"crimson-slime": crimsonSlime,
	"bronze-slime": bronzeSlime,
	"white-slime": whiteSlime,
	"clear-slime": clearSlime,
	"silver-slime": silverSlime,
	"black-slime": blackSlime,
	"shifting-slime": shiftingSlime,
} as const satisfies Readonly<Record<Exclude<SlimeSpecies, "slime">, Variant>>;
