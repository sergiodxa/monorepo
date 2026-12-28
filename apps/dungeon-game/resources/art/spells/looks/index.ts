/**
 * How each branch of magic looks, and the icon of every spell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Branches } from "~/app/services/game/magic/branches/index";
import type { SpellId } from "~/app/services/game/magic/spells";

import type { Drawing } from "../../item";

import type { BranchLook } from "./look";

import { BODY_LOOK } from "./body";
import { DARKNESS_LOOK } from "./darkness";
import { EARTH_LOOK } from "./earth";
import { ENERGY_LOOK } from "./energy";
import { FIRE_LOOK } from "./fire";
import { FORGE_LOOK } from "./forge";
import { ICE_LOOK } from "./ice";
import { ILLUSION_LOOK } from "./illusion";
import { LIGHT_LOOK } from "./light";
import { LIGHTNING_LOOK } from "./lightning";
import { METAL_LOOK } from "./metal";
import { NATURE_LOOK } from "./nature";
import { NECROMANCY_LOOK } from "./necromancy";
import { PORTAL_LOOK } from "./portals";
import { PROTECTION_LOOK } from "./protection";
import { RUNE_LOOK } from "./runes";
import { SOUND_LOOK } from "./sound";
import { THREAD_LOOK } from "./threads";
import { WAR_LOOK } from "./war";
import { WATER_LOOK } from "./water";
import { WIND_LOOK } from "./wind";

/** The branches by name. */
export const BRANCH_LOOKS: { readonly [Id in keyof Branches]: BranchLook<Id> } = {
	fire: FIRE_LOOK,
	ice: ICE_LOOK,
	lightning: LIGHTNING_LOOK,
	wind: WIND_LOOK,
	earth: EARTH_LOOK,
	light: LIGHT_LOOK,
	darkness: DARKNESS_LOOK,
	necromancy: NECROMANCY_LOOK,
	nature: NATURE_LOOK,
	runes: RUNE_LOOK,
	illusion: ILLUSION_LOOK,
	forge: FORGE_LOOK,
	water: WATER_LOOK,
	threads: THREAD_LOOK,
	portals: PORTAL_LOOK,
	war: WAR_LOOK,
	protection: PROTECTION_LOOK,
	body: BODY_LOOK,
	sound: SOUND_LOOK,
	energy: ENERGY_LOOK,
	metal: METAL_LOOK,
};

/** The icon of each spell for its slot and the menus, sixteen pixels wide. */
export const SPELL_ICONS: Readonly<Record<SpellId, Drawing>> = Object.assign(
	{},
	...Object.values(BRANCH_LOOKS).map(({ icons }) => icons),
);
