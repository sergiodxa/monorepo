/**
 * The monsters of the lair of the dragons, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { DRAGONS_SPECIES } from "./species";

import { CHIMERA } from "./chimera";
import { dragonOf } from "./dragon";
import { MANTICORE } from "./manticore";
import { SPHINX } from "./sphinx";
import { whelpOf } from "./whelp";
import { WYVERN } from "./wyvern";

/** What each monster of the style is. */
export const DRAGONS_MONSTERS = {
	"red-whelp": whelpOf("red"),
	"blue-whelp": whelpOf("blue"),
	"white-whelp": whelpOf("white"),
	"black-whelp": whelpOf("black"),
	"green-whelp": whelpOf("green"),
	wyvern: WYVERN,
	manticore: MANTICORE,
	chimera: CHIMERA,
	sphinx: SPHINX,
	"red-dragon": dragonOf("red"),
	"blue-dragon": dragonOf("blue"),
	"white-dragon": dragonOf("white"),
	"black-dragon": dragonOf("black"),
	"green-dragon": dragonOf("green"),
} as const satisfies Record<(typeof DRAGONS_SPECIES)[number], Monster>;
