/**
 * The names the dungeon gives to the foes that beat the character. A beginning and an ending are joined by
 * chance, and the ending belongs to the kind of creature, so a skeleton never sounds like a wolf.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { FoeSpecies } from "../types";

import { monsterOf } from "../styles/monsters";

/** How a name can begin, whoever it is for. */
const BEGINNINGS = [
	"Bal",
	"Bru",
	"Dor",
	"Dra",
	"Fen",
	"Gra",
	"Hal",
	"Ika",
	"Kar",
	"Lor",
	"Mal",
	"Mor",
	"Nar",
	"Or",
	"Rag",
	"Sar",
	"Tor",
	"Ul",
	"Var",
	"Zar",
] as const;

/** How the names of each kind of creature end. */
const ENDINGS = {
	bones: ["dun", "goth", "mok", "rat", "thar", "vek"],
	beasts: ["gar", "kra", "run", "sko", "tan", "wul"],
	crawlers: ["kix", "rix", "zra", "tek", "xis", "zil"],
	folk: ["bik", "do", "nok", "pik", "zo", "tuk"],
	spirits: ["ael", "eth", "iel", "mis", "ira", "une"],
	stones: ["bor", "dum", "gron", "mund", "rok", "tum"],
} as const;

/** A kind of creature, by how its names end. */
export type NameKind = keyof typeof ENDINGS;

/** The kind of creature of each species that came before the styles; one that is missing is made of bones. */
const KINDS: Readonly<Partial<Record<FoeSpecies, NameKind>>> = {
	bat: "beasts",
	wolf: "beasts",
	"ice-wolf": "beasts",
	salamander: "beasts",
	eel: "beasts",
	spider: "crawlers",
	wasp: "crawlers",
	crab: "crawlers",
	jelly: "crawlers",
	goblin: "folk",
	"goblin-archer": "folk",
	hunter: "folk",
	imp: "folk",
	fallen: "folk",
	sprite: "spirits",
	siren: "spirits",
	wisp: "spirits",
	treant: "stones",
	golem: "stones",
	turret: "stones",
};

/** The kind of creature a species is. */
export function kindOf(species: FoeSpecies): NameKind {
	return monsterOf(species)?.named ?? KINDS[species] ?? "bones";
}

/** A name for a foe of a species that none of the others has. */
export function nameFor(
	random: SeededRandom,
	species: FoeSpecies,
	taken: ReadonlyArray<string>,
): string {
	let endings = ENDINGS[kindOf(species)];
	let names = BEGINNINGS.flatMap((beginning) => endings.map((ending) => beginning + ending));
	return random.pick(names.filter((name) => !taken.includes(name)));
}
