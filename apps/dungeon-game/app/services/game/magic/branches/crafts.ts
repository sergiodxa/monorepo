/**
 * What the spells of every branch do as they leave, and what the places and the landings they put in a room
 * do there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Craft, FallRules, ZoneRules } from "../craft";
import type { SpellId } from "../spells";

import { BODY } from "./body/craft";
import { DARKNESS } from "./darkness/craft";
import { EARTH } from "./earth/craft";
import { ENERGY } from "./energy/craft";
import { FIRE } from "./fire/craft";
import { FORGE } from "./forge/craft";
import { ICE } from "./ice/craft";
import { ILLUSION } from "./illusion/craft";
import { LIGHT } from "./light/craft";
import { LIGHTNING } from "./lightning/craft";
import { METAL } from "./metal/craft";
import { NATURE } from "./nature/craft";
import { NECROMANCY } from "./necromancy/craft";
import { PORTAL_CRAFTS } from "./portals/craft";
import { PROTECTION } from "./protection/craft";
import { RUNIC_CRAFTS } from "./runes/craft";
import { SOUND } from "./sound/craft";
import { THREAD_CRAFTS } from "./threads/craft";
import { WAR } from "./war/craft";
import { WATER } from "./water/craft";
import { WIND } from "./wind/craft";

import type { Branches, FallKind, ZoneKind } from "./index";

/** What a branch does, with a rule for everything it declares. */
export interface Crafts<Id extends keyof Branches> {
	spells: Readonly<Record<keyof Branches[Id]["spells"], Craft>>;
	zones: Readonly<Record<Branches[Id]["zones"][number], ZoneRules>>;
	falls: Readonly<Record<Branches[Id]["falls"][number], FallRules>>;
}

/** The branches by name. */
const CRAFTED: { readonly [Id in keyof Branches]: Crafts<Id> } = {
	fire: FIRE,
	ice: ICE,
	lightning: LIGHTNING,
	wind: WIND,
	earth: EARTH,
	light: LIGHT,
	darkness: DARKNESS,
	necromancy: NECROMANCY,
	nature: NATURE,
	runes: RUNIC_CRAFTS,
	illusion: ILLUSION,
	forge: FORGE,
	water: WATER,
	threads: THREAD_CRAFTS,
	portals: PORTAL_CRAFTS,
	war: WAR,
	protection: PROTECTION,
	body: BODY,
	sound: SOUND,
	energy: ENERGY,
	metal: METAL,
};

/** Joins one part of every branch. */
function joined<Key extends string, Part>(part: "falls" | "spells" | "zones") {
	return Object.assign({}, ...Object.values(CRAFTED).map((crafts) => crafts[part])) as Readonly<
		Record<Key, Part>
	>;
}

/** What each spell does as it leaves. */
export const CRAFTS = joined<SpellId, Craft>("spells");

/** What each kind of place does besides hitting whoever is inside. */
export const ZONES = joined<ZoneKind, ZoneRules>("zones");

/** What each kind of thing leaves where it lands. */
export const FALLS = joined<FallKind, FallRules>("falls");
