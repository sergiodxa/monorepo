/**
 * The emblem of each branch of magic: a round seal of its color with its sign, for beside its name. The
 * icons of the spells are free shapes, so a seal is always a school and never one of the things it teaches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art";

import type { SpellElement } from "~/app/services/game/magic/spells";

import { BODY } from "./emblems/body";
import { DARKNESS } from "./emblems/darkness";
import { EARTH } from "./emblems/earth";
import { ENERGY } from "./emblems/energy";
import { FIRE } from "./emblems/fire";
import { FORGE } from "./emblems/forge";
import { ICE } from "./emblems/ice";
import { ILLUSION } from "./emblems/illusion";
import { LIGHT } from "./emblems/light";
import { LIGHTNING } from "./emblems/lightning";
import { METAL } from "./emblems/metal";
import { NATURE } from "./emblems/nature";
import { NECROMANCY } from "./emblems/necromancy";
import { PORTALS } from "./emblems/portals";
import { PROTECTION } from "./emblems/protection";
import { RUNES } from "./emblems/runes";
import { SOUND } from "./emblems/sound";
import { THREADS } from "./emblems/threads";
import { WAR } from "./emblems/war";
import { WATER } from "./emblems/water";
import { WIND } from "./emblems/wind";

/**
 * The seals by the name of their branch. A branch shows its own from the day it joins `Branches`, and one
 * without a seal here fails to compile.
 */
export const EMBLEMS = {
	fire: FIRE,
	ice: ICE,
	lightning: LIGHTNING,
	wind: WIND,
	earth: EARTH,
	light: LIGHT,
	darkness: DARKNESS,
	necromancy: NECROMANCY,
	nature: NATURE,
	runes: RUNES,
	illusion: ILLUSION,
	forge: FORGE,
	water: WATER,
	war: WAR,
	threads: THREADS,
	protection: PROTECTION,
	portals: PORTALS,
	body: BODY,
	sound: SOUND,
	energy: ENERGY,
	metal: METAL,
};

/** The emblem of each branch of the game. */
export const BRANCH_EMBLEMS: Readonly<Record<SpellElement, Bitmap<any, any>>> = EMBLEMS;
