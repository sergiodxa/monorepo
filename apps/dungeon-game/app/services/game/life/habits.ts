/**
 * What each kind does while nobody bothers it, by what it is: the dead and the machines neither sleep nor eat, beasts do
 * little else, and those with hands also practice, talk and sit by a fire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "../types";

import type { Pastime } from "./state";

/** A beast, which sleeps and eats. */
const BEAST: ReadonlyArray<Pastime> = ["asleep", "eating"];

/** One that is never seen asleep, for being always in the air or in the water. */
const RESTLESS: ReadonlyArray<Pastime> = ["eating"];

/** Someone with hands and company, who does all there is. */
const FOLK: ReadonlyArray<Pastime> = ["asleep", "eating", "warming", "practicing", "talking"];

/** Someone with hands who has nothing to warm, for living in the water. */
const SHORE: ReadonlyArray<Pastime> = ["asleep", "eating", "practicing", "talking"];

/** Someone dead who still remembers a trade. */
const UNDEAD: ReadonlyArray<Pastime> = ["practicing", "talking"];

/** Something made, which waits for an order. */
const MACHINE: ReadonlyArray<Pastime> = ["idling"];

/**
 * The habits of every kind that has any. The ones that wait hidden, the spirits and whoever is only a thing
 * that moves are out of it: they wait as they always did.
 */
const HABITS: Readonly<Partial<Record<FoeSpecies, ReadonlyArray<Pastime>>>> = {
	skeleton: UNDEAD,
	archer: UNDEAD,
	guard: UNDEAD,
	"skeleton-mage": UNDEAD,
	"skeleton-lancer": UNDEAD,
	bat: RESTLESS,
	wolf: BEAST,
	goblin: FOLK,
	"goblin-archer": FOLK,
	"goblin-mage": FOLK,
	"goblin-lancer": FOLK,
	"goblin-shield": FOLK,
	"rock-worm": BEAST,
	muki: ["asleep", "eating", "warming", "talking"],
	rat: BEAST,
	"giant-rat": BEAST,
	ghoul: RESTLESS,
	"young-bull": BEAST,
	"bull-devotee": FOLK,
	"common-minotaur": ["asleep", "eating", "practicing"],
	treant: ["asleep"],
	wasp: RESTLESS,
	hunter: FOLK,
	toad: BEAST,
	"marsh-witch": ["asleep", "eating", "warming"],
	mantis: ["asleep", "eating", "practicing"],
	weaver: ["asleep", "practicing"],
	harpy: BEAST,
	griffin: BEAST,
	"feathered-bear": BEAST,
	boar: BEAST,
	crab: BEAST,
	"tide-priest": UNDEAD,
	"hydra-spawn": BEAST,
	"common-hydra": BEAST,
	triton: SHORE,
	lamia: SHORE,
	basilisk: BEAST,
	gorgon: ["asleep", "practicing"],
	lizardman: SHORE,
	fishman: SHORE,
	octopus: BEAST,
	kappa: SHORE,
	golem: MACHINE,
	"mud-golem": MACHINE,
	"crystal-golem": MACHINE,
	"iron-golem": MACHINE,
	turret: MACHINE,
	"bronze-hound": MACHINE,
	automaton: MACHINE,
	"bronze-owl": MACHINE,
	"smith-shade": ["practicing"],
	salamander: ["asleep", "eating", "warming"],
	imp: ["eating", "warming", "talking"],
	"magma-snail": BEAST,
	"ash-bird": BEAST,
	succubus: ["talking"],
	"greater-demon": ["practicing", "talking"],
	cerberus: ["asleep"],
	orc: FOLK,
	"orc-crossbow": FOLK,
	"orc-warrior": FOLK,
	"orc-mage": FOLK,
	"orc-lancer": FOLK,
	ogre: ["asleep", "eating", "warming"],
	"common-cyclops": ["asleep", "eating", "warming"],
	"ice-wolf": BEAST,
	"frost-archer": UNDEAD,
	"frozen-knight": UNDEAD,
	"empty-armor": ["practicing"],
	berserker: FOLK,
	"ice-giant": ["asleep", "eating", "warming"],
	raven: RESTLESS,
	oni: FOLK,
	werewolf: ["asleep", "eating", "warming"],
	"two-tailed-cat": ["asleep", "eating", "warming"],
	troll: ["asleep", "eating", "warming"],
	vampire: ["talking"],
	"dark-mage": ["asleep", "eating", "warming", "practicing", "talking"],
	manticore: BEAST,
	sphinx: ["asleep"],
	chimera: BEAST,
	wyvern: BEAST,
	"black-whelp": BEAST,
	"green-whelp": BEAST,
	"blue-whelp": BEAST,
	"red-whelp": BEAST,
	"white-whelp": BEAST,
};

/** What a kind may be found doing; empty for one that only waits. */
export function habitsOf(species: FoeSpecies): ReadonlyArray<Pastime> {
	return HABITS[species] ?? [];
}
