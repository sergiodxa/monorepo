/**
 * The drawing of every lord of an element, with the height of its head and the pose of its call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LordSpecies } from "~/app/services/game/lords/kinds";

import type { StyleCreature } from "../../styles/look";

import { EREBUS } from "./erebus";
import { GNOME } from "./gnome";
import { IFRIT } from "./ifrit";
import { JOKUL } from "./jokul";
import { LUCERO } from "./lucero";
import { RAIJU } from "./raiju";
import { SYLPH } from "./sylph";
import { UNDINE } from "./undine";

/** How each one looks. */
export const LORD_CREATURES: Readonly<Record<LordSpecies, StyleCreature>> = {
	ifrit: IFRIT,
	gnome: GNOME,
	sylph: SYLPH,
	undine: UNDINE,
	jokul: JOKUL,
	raiju: RAIJU,
	erebus: EREBUS,
	lucero: LUCERO,
};

/** One part of every lord, by species. */
export function eachLordLook<Part>(pick: (lord: StyleCreature) => Part): Record<LordSpecies, Part> {
	let entries = Object.entries(LORD_CREATURES).map(([name, lord]) => [name, pick(lord)]);
	return Object.fromEntries(entries) as Record<LordSpecies, Part>;
}
