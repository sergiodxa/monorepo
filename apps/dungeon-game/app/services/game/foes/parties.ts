/**
 * Who lives in each stratum: the groups that wait in its rooms, mixed so that every one asks for
 * something else, who comes with its boss, and the ground each species waits on. The generator of the
 * floors asks here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "../types";
import type { BossRule, Cast, Ground, Party, Stratum, StratumId } from "../world/types";

import { elementalsOn } from "../styles/elementals/groups";
import { ghostsOn } from "../styles/ghosts/groups";
import { golemsOn } from "../styles/golems/groups";
import { STYLES, styleNamed } from "../styles/index";
import { monsterOf } from "../styles/monsters";
import { slimesOn } from "../styles/slimes/groups";
import { tradesOn } from "../styles/trades/groups";
import { DEPTHS } from "../world/balance";

import { BOSS_OF } from "./bosses";

/**
 * The groups of each stratum, by the floor of the fifteen they are first met on. Every species is met
 * alone or with one of its own before it comes with others.
 */
const PARTIES: Readonly<Record<StratumId, ReadonlyArray<Party>>> = {
	caves: [
		{ from: 1, species: ["skeleton"] },
		{ from: 1, species: ["skeleton", "skeleton"] },
		{ from: 1, species: ["skeleton", "archer"] },
		{ from: 2, species: ["bat", "bat", "bat"] },
		{ from: 3, species: ["guard"] },
		{ from: 3, species: ["wolf", "wolf"] },
		{ from: 4, species: ["goblin", "goblin"] },
		{ from: 4, species: ["guard", "archer"] },
		{ from: 5, species: ["goblin-mage"] },
		{ from: 5, species: ["skeleton", "bat", "bat"] },
		{ from: 6, species: ["goblin", "goblin-archer"] },
		{ from: 7, species: ["wolf", "wolf", "wolf"] },
		{ from: 8, species: ["guard", "skeleton", "archer"] },
		{ from: 9, species: ["goblin", "goblin", "goblin-archer"] },
		{ from: 6, species: ["goblin", "goblin-mage"] },
		{ from: 11, species: ["guard", "goblin-archer", "goblin-archer"] },
		{ from: 12, species: ["guard", "bat", "bat", "archer"] },
	],
	forest: [
		{ from: 1, species: ["wasp", "wasp"] },
		{ from: 1, species: ["spider"] },
		{ from: 1, species: ["hunter"] },
		{ from: 2, species: ["wasp", "wasp", "wasp"] },
		{ from: 3, species: ["treant"] },
		{ from: 3, species: ["spider", "spider"] },
		{ from: 4, species: ["sprite", "wasp"] },
		{ from: 5, species: ["treant", "hunter"] },
		{ from: 6, species: ["spider", "hunter"] },
		{ from: 7, species: ["sprite", "wasp", "wasp", "wasp"] },
		{ from: 8, species: ["treant", "spider", "spider"] },
		{ from: 9, species: ["sprite", "treant"] },
		{ from: 11, species: ["hunter", "hunter", "spider"] },
		{ from: 12, species: ["sprite", "treant", "hunter"] },
	],
	ruins: [
		{ from: 1, species: ["crab"] },
		{ from: 1, species: ["jelly", "jelly"] },
		{ from: 1, species: ["eel"] },
		{ from: 2, species: ["jelly", "jelly", "jelly"] },
		{ from: 3, species: ["drowned"] },
		{ from: 3, species: ["crab", "crab"] },
		{ from: 4, species: ["siren", "crab"] },
		{ from: 5, species: ["drowned", "eel"] },
		{ from: 6, species: ["eel", "eel"] },
		{ from: 7, species: ["siren", "jelly", "jelly", "jelly"] },
		{ from: 8, species: ["crab", "crab", "eel"] },
		{ from: 9, species: ["siren", "drowned"] },
		{ from: 11, species: ["drowned", "jelly", "jelly"] },
		{ from: 12, species: ["siren", "drowned", "crab"] },
	],
	forge: [
		{ from: 1, species: ["imp", "imp"] },
		{ from: 1, species: ["salamander"] },
		{ from: 1, species: ["turret"] },
		{ from: 2, species: ["imp", "imp", "imp"] },
		{ from: 3, species: ["golem"] },
		{ from: 3, species: ["salamander", "salamander"] },
		{ from: 4, species: ["smith-shade", "imp"] },
		{ from: 5, species: ["golem", "turret"] },
		{ from: 6, species: ["salamander", "turret"] },
		{ from: 7, species: ["smith-shade", "imp", "imp", "imp"] },
		{ from: 8, species: ["golem", "salamander"] },
		{ from: 9, species: ["smith-shade", "golem"] },
		{ from: 11, species: ["golem", "imp", "imp"] },
		{ from: 12, species: ["smith-shade", "salamander", "turret"] },
	],
	frozen: [
		{ from: 1, species: ["wisp", "wisp"] },
		{ from: 1, species: ["ice-wolf"] },
		{ from: 1, species: ["frost-archer"] },
		{ from: 2, species: ["wisp", "wisp", "wisp"] },
		{ from: 3, species: ["ice-wolf", "ice-wolf"] },
		{ from: 4, species: ["wight", "wisp"] },
		{ from: 5, species: ["fallen"] },
		{ from: 6, species: ["ice-wolf", "frost-archer"] },
		{ from: 7, species: ["wight", "wisp", "wisp", "wisp"] },
		{ from: 8, species: ["fallen", "frost-archer"] },
		{ from: 9, species: ["ice-wolf", "ice-wolf", "ice-wolf"] },
		{ from: 11, species: ["wight", "ice-wolf", "frost-archer"] },
		{ from: 12, species: ["fallen", "fallen"] },
	],
};

/** The most foes of a species that any group brings together, which tells the heavy ones from a swarm. */
export function mostTogether(kind: FoeSpecies): number {
	let styled = Object.values(STYLES).flatMap(({ parties }) => parties);
	let groups = [...Object.values(PARTIES).flat(), ...styled];
	return Math.max(1, ...groups.map(({ species }) => species.filter((one) => one === kind).length));
}

/** How many of the latest groups a floor chooses from, so the first ones fade away. */
const AT_ONCE = 9;

/** How many of the latest groups of a style a floor chooses from; the stratum around it adds half as many. */
const OF_STYLE = 8;

/** How many of the groups of each rule of the Abyss a floor chooses from, besides the mixed ones. */
const FROM_EACH = 4;

/** The groups of a stratum by one of its fifteen floors, counted from 1. */
function groupsOf(id: StratumId, floor: number): ReadonlyArray<Party> {
	return PARTIES[id].filter(({ from }) => from <= floor).slice(-AT_ONCE);
}

/** Who turns up in every stratum, whatever its style, by the floor of the fifteen they are first met on. */
const ANYWHERE: ReadonlyArray<Party> = [
	{ from: 4, species: ["wandering-eye"] },
	{ from: 9, species: ["wandering-eye", "wandering-eye"] },
];

/** The cubes of jelly, the largest of those that turn up anywhere, and the first floor of a stratum with any. */
const CUBES: Party = { from: 7, species: ["gel-cube"] };

/** The whelp of each stratum, which comes alone, and the first of its fifteen floors with one. */
const WHELPS: Readonly<Record<StratumId, Party>> = {
	caves: { from: 10, species: ["black-whelp"] },
	forest: { from: 10, species: ["green-whelp"] },
	ruins: { from: 10, species: ["blue-whelp"] },
	forge: { from: 10, species: ["red-whelp"] },
	frozen: { from: 10, species: ["white-whelp"] },
};

/** The groups of the ones that belong to no stratum on one of its fifteen floors: the families, and the latest of the rest. */
function roamingOn(stratum: Stratum, floor: number): ReadonlyArray<Party> {
	let { id } = stratum;
	let whelps = id === "abyss" ? [] : [WHELPS[id]];
	let others = ANYWHERE.filter(({ from }) => from <= floor).slice(-1);
	let known = [
		...slimesOn(stratum),
		...elementalsOn(stratum),
		...golemsOn(stratum),
		...ghostsOn(stratum),
		...tradesOn(stratum),
		CUBES,
		...whelps,
	].filter(({ from }) => from <= floor);
	return [...known, ...others];
}

/** The groups of a style by one of its three floors, counted from 1; none for one still without monsters. */
function styledOn({ dragons, fallen, style }: Stratum, floor: number): ReadonlyArray<Party> {
	let parties = styleNamed(style)?.parties ?? [];
	let isMet = (party: Party) =>
		party.from <= floor &&
		(party.after === undefined || fallen.includes(party.after)) &&
		(party.dragons === undefined || party.dragons === dragons);
	return parties.filter(isMet).slice(-OF_STYLE);
}

/** Groups led by one stratum with the back row of another: they never fight alike. */
function mix(
	front: ReadonlyArray<Party>,
	back: ReadonlyArray<Party>,
	from: number,
): ReadonlyArray<Party> {
	return front.map(({ species }, index) => {
		let others = back[index % back.length]!.species;
		return { from, species: [species[0]!, ...others.slice(-2)] };
	});
}

/** The groups of a floor of the Abyss, from both of its rules and from the two together. */
function abyssOf([one, other]: ReadonlyArray<StratumId>, from: number): ReadonlyArray<Party> {
	let first = PARTIES[one ?? "caves"].slice(-FROM_EACH);
	let second = PARTIES[other ?? one ?? "caves"].slice(-FROM_EACH);
	let whole = [...first, ...second].map(({ species }) => ({ from, species }));
	return [...whole, ...mix(first, second, from), ...mix(second, first, from)];
}

/** How many of the groups of the rules around a lair of dragons still come into it. */
const AT_LAIR = 3;

/** The groups of a lair of dragons, where nearly everybody is one of its own, its slimes included. */
function lairOf(stratum: Stratum, styled: ReadonlyArray<Party>): ReadonlyArray<Party> {
	let { from, rules } = stratum;
	let own = [...styled, ...slimesOn(stratum)].map(({ species }) => ({ species, from }));
	return [...own, ...abyssOf(rules, from).slice(0, AT_LAIR)];
}

/** The species that can wait on a floor, each once, for the jobs, the outbreaks and the rumors. */
export function speciesOn(stratum: Stratum, floor: number): FoeSpecies[] {
	return [...new Set(CAST.partiesOf(stratum, floor).flatMap(({ species }) => species))];
}

/** Who waits with each boss: few, of the kind its own fight leaves room for. */
const MINIONS: Readonly<Record<BossRule, ReadonlyArray<FoeSpecies>>> = {
	caves: ["skeleton", "skeleton"],
	forest: ["spider", "spider"],
	ruins: ["jelly", "jelly"],
	forge: ["imp", "imp"],
	frozen: ["ice-wolf", "ice-wolf"],
	abyss: ["red-whelp", "red-whelp"],
};

/** The boss of a stratum, first, and the minions that wait with it. */
export function bossPartyOf(stratum: BossRule): FoeSpecies[] {
	return [BOSS_OF[stratum], ...MINIONS[stratum]];
}

/** The ground each species that hides waits on, of those that came before the styles. */
const HABITATS: Readonly<Partial<Record<FoeSpecies, Ground>>> = {
	spider: '"',
	eel: "~",
	jelly: "~",
};

/** The ground a species waits on where a room has some of it; plain floor for most. */
export function habitatOf(species: FoeSpecies): Ground {
	return HABITATS[species] ?? monsterOf(species)?.habitat ?? ".";
}

/** The inhabitants of every stratum, for the generator of the floors. */
export const CAST: Cast = {
	partiesOf(stratum: Stratum, floor: number): ReadonlyArray<Party> {
		let { dragons, from, id, rules } = stratum;
		let begins = floor - ((floor - 1) % DEPTHS.style);
		let styled = styledOn(stratum, floor - begins + 1);
		if (id === "abyss") {
			if (dragons !== undefined) return lairOf(stratum, styled);
			let own = styled.slice(-FROM_EACH).map(({ species }) => ({ from, species }));
			let around = abyssOf(rules, from);
			let roaming = roamingOn(stratum, DEPTHS.stratum).map(({ species }) => ({ species, from }));
			let known = [...around, ...roaming];
			return own.length === 0 ? known : [...own, ...known, ...mix(own, around, from)];
		}
		let around = groupsOf(id, floor - from + 1);
		if (styled.length > 0) around = around.slice(-Math.ceil(styled.length / 2));
		around = [...around, ...roamingOn(stratum, floor - from + 1)];
		return [
			...around.map(({ species, from: first }) => ({ species, from: first + from - 1 })),
			...styled.map(({ species, from: first }) => ({ species, from: first + begins - 1 })),
		];
	},
	bossPartyOf,
	habitatOf,
};
