/**
 * Which recorded voice each weapon, foe and boss speaks with. A species without sounds of its own
 * borrows those of the closest one, so nothing in the dungeon attacks in silence.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GuardSpecies } from "~/app/services/game/foes/bosses";
import type { KingSpecies } from "~/app/services/game/kings/kinds";
import type { LordSpecies } from "~/app/services/game/lords/kinds";
import type { StyleSpecies } from "~/app/services/game/styles/species";
import type { FoeSpecies, WeaponKind } from "~/app/services/game/types";

import { GUARDS } from "~/app/services/game/foes/bosses";
import { isKing, KINGS } from "~/app/services/game/kings/kinds";
import { isLord, LORDS } from "~/app/services/game/lords/kinds";
import { STYLE_SPECIES } from "~/app/services/game/styles/species";
import { isHead } from "~/app/services/game/tiamat/kinds";

import type { SoundName } from "./sounds";

/** The species with sounds of their own that others can borrow. */
type Voice =
	| "wolf"
	| "goblin"
	| "spider"
	| "treant"
	| "wasp"
	| "eel"
	| "crab"
	| "siren"
	| "golem"
	| "salamander"
	| "imp"
	| "wisp"
	| "wight"
	| "bell"
	| "geode"
	| "prism"
	| "dial"
	| "marble"
	| "crook";

/** The bosses that roar; whoever went before is a person, and sounds like their weapon. */
type Roarer = GuardSpecies | KingSpecies | LordSpecies;

/** What the character strikes with, a bare fist included. */
export type Striking = WeaponKind | "fists";

/** The voice of each species; those left out give no warning and cut the air as a sword does. */
const VOICES: Readonly<Partial<Record<FoeSpecies, Voice>>> = {
	wolf: "wolf",
	goblin: "goblin",
	"goblin-archer": "goblin",
	spider: "spider",
	treant: "treant",
	sprite: "wisp",
	wasp: "wasp",
	eel: "eel",
	drowned: "wight",
	crab: "crab",
	siren: "siren",
	jelly: "eel",
	golem: "golem",
	salamander: "salamander",
	imp: "imp",
	"smith-shade": "wight",
	turret: "golem",
	"ice-wolf": "wolf",
	wisp: "wisp",
	"frost-archer": "wight",
	wight: "wight",
	bellringer: "bell",
	"lantern-moth": "wisp",
	"quarry-ram": "golem",
	"geode-mole": "geode",
	"prism-heron": "prism",
	"dial-tortoise": "dial",
	"marble-dancer": "marble",
	"hollow-shepherd": "crook",
	guardian: "golem",
	minotaur: "golem",
	arachne: "spider",
	hydra: "eel",
	talos: "golem",
	fenrir: "wolf",
	fafnir: "salamander",
	typhon: "golem",
	leviathan: "eel",
	lindorm: "wolf",
	nidhogg: "salamander",
	ladon: "spider",
};

/** The species whose shot is an arrow, which sounds like one whoever lets it go. */
const ARCHERS: ReadonlySet<FoeSpecies> = new Set<FoeSpecies>([
	"archer",
	"goblin-archer",
	"hunter",
	"frost-archer",
	"fallen",
	"forerunner",
]);

/** The bosses with a roar. */
const ROARERS: ReadonlySet<FoeSpecies> = new Set<Roarer>([...GUARDS, ...KINGS, ...LORDS]);

/** Whether a species is a boss with a roar. */
function isRoarer(species: FoeSpecies): species is Roarer {
	return ROARERS.has(species);
}

/** Whether a species came with a style, all of which have two sounds named after them. */
export function hasOwnVoice(species: FoeSpecies): species is StyleSpecies {
	let known: ReadonlyArray<FoeSpecies> = STYLE_SPECIES;
	return known.includes(species);
}

/** Whether a species calls others that serve it, and has seven sounds named after it. */
function isRuler(species: FoeSpecies): species is KingSpecies | LordSpecies {
	return isKing(species) || isLord(species);
}

/** What warns of a species' attack, or null for one whose body alone gives the warning. */
export function warningOf(species: FoeSpecies): SoundName | null {
	if (hasOwnVoice(species) || isRuler(species) || isHead(species)) return `${species}-signal`;
	let voice = VOICES[species];
	return voice === undefined ? null : `${voice}-signal`;
}

/** The sound of a king or a lord as it calls its own, or null for anybody else and for the one that calls nobody. */
export function callOf(species: FoeSpecies): SoundName | null {
	return isRuler(species) && species !== "slime-king" ? `${species}-call` : null;
}

/** What the attack of a species sounds like. */
export function attackOf(species: FoeSpecies): SoundName {
	if (species === "bat") return "flap";
	if (hasOwnVoice(species) || isRuler(species) || isHead(species)) return `${species}-attack`;
	let voice = VOICES[species];
	return voice === undefined ? "swing" : `${voice}-attack`;
}

/** What a species' shot sounds like: an arrow, or its own voice when it throws something else. */
export function shotOf(species: FoeSpecies): SoundName {
	return ARCHERS.has(species) ? "shot" : attackOf(species);
}

/** A moment of a boss's fight, or null for a foe that has no such moment. */
export function bossSoundOf(
	species: FoeSpecies,
	moment: "fall" | "phase" | "roar" | "tired",
): SoundName | null {
	return isRoarer(species) ? `${species}-${moment}` : null;
}

/** Every sound beyond the everyday ones that a species can make. */
export function soundsOfSpecies(species: FoeSpecies): SoundName[] {
	let names = [warningOf(species), attackOf(species), shotOf(species)];
	for (let moment of ["roar", "phase", "tired", "fall"] as const) {
		names.push(bossSoundOf(species, moment));
	}
	names.push(callOf(species));
	if (species === "forerunner") names.push("yield");
	return names.filter((name) => name !== null);
}

/** A weapon cutting the air; for what shoots, the shot let go. */
export function swingOf(weapon: Striking): SoundName {
	if (weapon === "long-sword") return "swing";
	if (weapon === "bow") return "bow-release";
	return `swing-${weapon === "fists" ? "cestus" : weapon}`;
}

/** A weapon reaching a foe, deeper for the last hit of its chain and for a charged one. */
export function strikeOf(weapon: Striking, isFinisher: boolean): SoundName {
	let named = weapon === "fists" ? "cestus" : weapon;
	if (isFinisher) return `finish-${named}`;
	if (named === "long-sword") return "hit";
	return named === "bow" ? "bow-hit" : `hit-${named}`;
}

/** Every sound a weapon can make in the character's hands. */
export function soundsOfWeapon(weapon: Striking): SoundName[] {
	let names = [swingOf(weapon), strikeOf(weapon, false), strikeOf(weapon, true)];
	if (weapon === "sling") return ["sling-whirl", ...names];
	if (weapon === "chakram") return ["chakram-ready", ...names, "chakram-catch"];
	return weapon === "bow" ? ["bow-draw", ...names] : names;
}
