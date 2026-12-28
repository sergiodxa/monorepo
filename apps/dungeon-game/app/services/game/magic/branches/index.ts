/**
 * Every branch of magic. Its order is the one of the menus, the shop and the wiki, so a new branch goes
 * at the end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { BODY } from "./body/spells";
import { DARKNESS } from "./darkness/spells";
import { EARTH } from "./earth/spells";
import { ENERGY } from "./energy/spells";
import { FIRE } from "./fire/spells";
import { FORGE } from "./forge/spells";
import { ICE } from "./ice/spells";
import { ILLUSION } from "./illusion/spells";
import { LIGHT } from "./light/spells";
import { LIGHTNING } from "./lightning/spells";
import { METAL } from "./metal/spells";
import { NATURE } from "./nature/spells";
import { NECROMANCY } from "./necromancy/spells";
import { PORTALS } from "./portals/spells";
import { PROTECTION } from "./protection/spells";
import { RUNIC } from "./runes/spells";
import { SOUND } from "./sound/spells";
import { THREADS } from "./threads/spells";
import { WAR } from "./war/spells";
import { WATER } from "./water/spells";
import { WIND } from "./wind/spells";

/** The branches by name. */
export const BRANCHES = {
	fire: FIRE,
	ice: ICE,
	lightning: LIGHTNING,
	wind: WIND,
	earth: EARTH,
	light: LIGHT,
	darkness: DARKNESS,
	necromancy: NECROMANCY,
	nature: NATURE,
	runes: RUNIC,
	illusion: ILLUSION,
	forge: FORGE,
	water: WATER,
	threads: THREADS,
	portals: PORTALS,
	war: WAR,
	protection: PROTECTION,
	body: BODY,
	sound: SOUND,
	energy: ENERGY,
	metal: METAL,
} as const;

/** The branches by name, each as it was declared. */
export type Branches = typeof BRANCHES;

/** The branch a spell belongs to. */
export type BranchOf<Spell> = {
	[Id in keyof Branches]: Spell extends keyof Branches[Id]["spells"] ? Id : never;
}[keyof Branches];

/** One of the kinds of place a spell keeps in a room. */
export type ZoneKind = { [Id in keyof Branches]: Branches[Id]["zones"][number] }[keyof Branches];

/** One of the kinds of thing a spell has about to land. */
export type FallKind = { [Id in keyof Branches]: Branches[Id]["falls"][number] }[keyof Branches];

/** The numbers of the places and the landings of every branch, by name. */
export const SHAPES: Readonly<Record<string, object>> = Object.assign(
	{},
	...Object.values(BRANCHES).map(({ shapes }) => shapes),
);
