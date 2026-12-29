/**
 * How the monsters of the lair of the dragons look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DRAGONS_SPECIES } from "~/app/services/game/styles/dragons/species";

import type { StyleCreature } from "../look";

import { CHIMERA } from "./chimera";
import { DRAGONS } from "./dragon";
import { MANTICORE } from "./manticore";
import { SPHINX } from "./sphinx";
import { WHELPS } from "./whelp";
import { WYVERN } from "./wyvern";

/** The monsters by species. */
export const DRAGONS_CREATURES = {
	"red-whelp": WHELPS.red,
	"blue-whelp": WHELPS.blue,
	"white-whelp": WHELPS.white,
	"black-whelp": WHELPS.black,
	"green-whelp": WHELPS.green,
	wyvern: WYVERN,
	manticore: MANTICORE,
	chimera: CHIMERA,
	sphinx: SPHINX,
	"red-dragon": DRAGONS.red,
	"blue-dragon": DRAGONS.blue,
	"white-dragon": DRAGONS.white,
	"black-dragon": DRAGONS.black,
	"green-dragon": DRAGONS.green,
} as const satisfies Record<(typeof DRAGONS_SPECIES)[number], StyleCreature>;
