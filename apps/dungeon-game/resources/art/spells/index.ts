/**
 * The drawings of magic, by the id of each spell. The parts of a spell are named after what it does with
 * them: it flies, lands, explodes or stays on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BranchOf, Branches } from "~/app/services/game/magic/branches/index";
import type { SpellId } from "~/app/services/game/magic/spells";

import type { Animation } from "./effect";

import { BODY_ANIMATIONS } from "./body";
import { DARKNESS_ANIMATIONS } from "./darkness";
import { EARTH_ANIMATIONS } from "./earth";
import { ENERGY_ANIMATIONS } from "./energy";
import { FIRE_ANIMATIONS } from "./fire";
import { FORGE_ANIMATIONS } from "./forge";
import { ICE_ANIMATIONS } from "./ice";
import { ILLUSION_ANIMATIONS } from "./illusion";
import { LIGHT_ANIMATIONS } from "./light";
import { LIGHTNING_ANIMATIONS } from "./lightning";
import { METAL_ANIMATIONS } from "./metal";
import { NATURE_ANIMATIONS } from "./nature";
import { NECROMANCY_ANIMATIONS } from "./necromancy";
import { PORTAL_ANIMATIONS } from "./portals";
import { PROTECTION_ANIMATIONS } from "./protection";
import { RUNE_ANIMATIONS } from "./runes";
import { SOUND_ANIMATIONS } from "./sound";
import { THREAD_ANIMATIONS } from "./threads";
import { WAR_ANIMATIONS } from "./war";
import { WATER_ANIMATIONS } from "./water";
import { WIND_ANIMATIONS } from "./wind";

/** The animations of the spells of each branch. */
const ANIMATIONS = {
	fire: FIRE_ANIMATIONS,
	ice: ICE_ANIMATIONS,
	lightning: LIGHTNING_ANIMATIONS,
	wind: WIND_ANIMATIONS,
	earth: EARTH_ANIMATIONS,
	light: LIGHT_ANIMATIONS,
	darkness: DARKNESS_ANIMATIONS,
	necromancy: NECROMANCY_ANIMATIONS,
	nature: NATURE_ANIMATIONS,
	runes: RUNE_ANIMATIONS,
	illusion: ILLUSION_ANIMATIONS,
	forge: FORGE_ANIMATIONS,
	water: WATER_ANIMATIONS,
	threads: THREAD_ANIMATIONS,
	portals: PORTAL_ANIMATIONS,
	war: WAR_ANIMATIONS,
	protection: PROTECTION_ANIMATIONS,
	body: BODY_ANIMATIONS,
	sound: SOUND_ANIMATIONS,
	energy: ENERGY_ANIMATIONS,
	metal: METAL_ANIMATIONS,
} as const satisfies {
	readonly [Id in keyof Branches]: Readonly<
		Record<keyof Branches[Id]["spells"], Readonly<Record<string, Animation>>>
	>;
};

/** The animations of a spell, by the names of its own parts. */
type AnimationsOf<
	Id extends SpellId,
	Drawn = (typeof ANIMATIONS)[BranchOf<Id>],
> = Id extends keyof Drawn ? Drawn[Id] : never;

/** Every animation of each spell. */
export const SPELL_ANIMATIONS = Object.assign({}, ...Object.values(ANIMATIONS)) as {
	readonly [Id in SpellId]: AnimationsOf<Id>;
};
