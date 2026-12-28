/**
 * Those who fight by the character's own rules: the fallen adventurers, and the one who went before.
 * They chain hits, spend stamina, raise a shield, roll and drink. The last one masters the style of the
 * god the character chose.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Branch } from "../magic/branch";
import type { SpellElement } from "../magic/spells";
import type { WeaponKind } from "../types";

import { BRANCHES } from "../magic/branches/index";

import type { Move } from "./moves";
import type { Phase, Species } from "./species";

/** The hits of a weapon's chain, the first one with the clearest signal. */
function chain(
	hits: number,
	blow: { reach: number; arc: number; windup: number; quick: number; cost: number; step: number },
	finisher: { power: number; arc: number; windup: number },
): Move[] {
	return Array.from({ length: hits }, (_, index) => {
		let isLast = index === hits - 1;
		let others = index === 0 ? blow.windup : blow.quick;
		return {
			id: `cut-${index + 1}`,
			kind: "sweep",
			windup: isLast ? finisher.windup : others,
			rest: 0.7,
			cost: blow.cost,
			range: { from: 0, to: blow.reach + 16 },
			reach: blow.reach,
			arc: isLast ? finisher.arc : blow.arc,
			time: 0.16,
			step: blow.step,
			power: isLast ? finisher.power : 1,
			follow: index > 0,
			...(isLast ? {} : { next: `cut-${index + 2}` }),
		} as const;
	});
}

/** The chain of a long sword, slower than the character's so each hit can be seen coming. */
const SWORD_CHAIN = chain(
	3,
	{ reach: 30, arc: 1.15, windup: 0.42, quick: 0.26, cost: 13, step: 110 },
	{ power: 1.5, arc: 1.75, windup: 0.4 },
);

/** An adventurer the dungeon kept, who still fights as one. */
export const FALLEN: Species = {
	role: "armored",
	stratum: "frozen",
	manner: "duel",
	speed: 58,
	sight: 140,
	power: 1.7,
	protection: 1.6,
	life: 2,
	shield: 0.9,
	turn: { shielded: 0.2, bare: 0 },
	patience: { base: 0.5, each: 0.25 },
	moves: SWORD_CHAIN,
};

/** What anyone with a staff or a scepter does: a bolt from afar, and a blow with the wood up close. */
const WITH_STAFF: ReadonlyArray<Move> = [
	{
		id: "bolt",
		kind: "shoot",
		shot: "bolt",
		windup: 0.7,
		rest: 0.9,
		cost: 28,
		power: 0.9,
		range: { from: 34, to: 220 },
		speed: 165,
	},
	...chain(
		1,
		{ reach: 32, arc: 1.1, windup: 0.55, quick: 0.4, cost: 16, step: 60 },
		{ power: 0.8, arc: 1.1, windup: 0.55 },
	),
];

/** What each weapon does in the hands of the one who went before or of a body that got up. */
const WEAPON_MOVES: Partial<Record<WeaponKind | "fists", ReadonlyArray<Move>>> = {
	fists: chain(
		2,
		{ reach: 22, arc: 0.9, windup: 0.42, quick: 0.3, cost: 9, step: 120 },
		{ power: 1.3, arc: 0.9, windup: 0.42 },
	),
	"long-sword": SWORD_CHAIN,
	spear: chain(
		3,
		{ reach: 46, arc: 0.4, windup: 0.44, quick: 0.3, cost: 13, step: 60 },
		{ power: 1.6, arc: 0.4, windup: 0.46 },
	),
	trident: chain(
		3,
		{ reach: 40, arc: 0.6, windup: 0.46, quick: 0.32, cost: 14, step: 70 },
		{ power: 1.5, arc: 0.6, windup: 0.5 },
	),
	dagger: chain(
		5,
		{ reach: 26, arc: 0.9, windup: 0.42, quick: 0.26, cost: 9, step: 150 },
		{ power: 1.6, arc: 0.8, windup: 0.4 },
	),
	cestus: chain(
		6,
		{ reach: 24, arc: 0.9, windup: 0.42, quick: 0.26, cost: 8, step: 150 },
		{ power: 1.7, arc: 1, windup: 0.42 },
	),
	hammer: chain(
		2,
		{ reach: 36, arc: 1.3, windup: 0.54, quick: 0.42, cost: 20, step: 110 },
		{ power: 1.5, arc: Math.PI, windup: 0.56 },
	),
	"heavy-sword": chain(
		2,
		{ reach: 38, arc: 1.5, windup: 0.6, quick: 0.48, cost: 20, step: 90 },
		{ power: 1.6, arc: 2, windup: 0.6 },
	),
	"short-sword": chain(
		3,
		{ reach: 27, arc: 1.05, windup: 0.42, quick: 0.28, cost: 11, step: 120 },
		{ power: 1.35, arc: 1.4, windup: 0.4 },
	),
	sling: [
		{
			id: "stone",
			kind: "shoot",
			shot: "stone",
			windup: 0.5,
			rest: 0.45,
			cost: 18,
			power: 0.6,
			range: { from: 0, to: 200 },
			speed: 210,
			next: "heavy-stone",
		},
		{
			id: "heavy-stone",
			kind: "shoot",
			shot: "stone",
			windup: 0.8,
			rest: 1.3,
			cost: 26,
			power: 1.1,
			range: { from: 0, to: 200 },
			speed: 190,
			follow: true,
			effects: { drag: -16 },
		},
	],
	chakram: [
		{
			id: "chakram",
			kind: "throw",
			windup: 0.55,
			rest: 1.4,
			cost: 26,
			power: 0.75,
			range: { from: 0, to: 130 },
			flies: 0.9,
			height: 6,
			radius: 9,
			comes: true,
			hands: "full",
		},
		{
			id: "punch",
			kind: "sweep",
			windup: 0.42,
			rest: 0.8,
			cost: 12,
			range: { from: 0, to: 26 },
			reach: 24,
			arc: 0.9,
			time: 0.16,
			power: 0.5,
			hands: "empty",
		},
	],
	staff: WITH_STAFF,
	scepter: WITH_STAFF,
	bow: [
		{
			id: "arrow",
			kind: "shoot",
			shot: "arrow",
			windup: 0.6,
			rest: 0.55,
			cost: 26,
			power: 0.8,
			range: { from: 0, to: 260 },
			speed: 185,
			next: "arrow-2",
		},
		{
			id: "arrow-2",
			kind: "shoot",
			shot: "arrow",
			windup: 0.55,
			rest: 1.4,
			cost: 28,
			power: 0.7,
			range: { from: 0, to: 260 },
			speed: 185,
			count: 3,
			spread: 0.3,
			follow: true,
		},
	],
};

/** The attacks of somebody who fights with a weapon. */
export function movesWith(weapon: WeaponKind): ReadonlyArray<Move> {
	return WEAPON_MOVES[weapon] ?? SWORD_CHAIN;
}

/** The numbers the spells of every branch share; a basic one is known before an advanced one. */
const SPELL = { windup: 0.7, rest: 0.7, cost: 16, range: { from: 40, to: 260 } } as const;

/** The turn that ends the patience of a character who stays too close, learned for the last phase. */
const WHIRL: Move = {
	id: "whirl",
	kind: "sweep",
	windup: 0.7,
	rest: 0.9,
	cost: 26,
	range: { from: 0, to: 40 },
	reach: 38,
	arc: Math.PI,
	time: 0.3,
	power: 1.5,
	cooldown: 4,
};

/** What someone who mastered the style of a god fights with. */
interface Style {
	weapon: WeaponKind | "fists";
	/** The elements they cast, the first one with its advanced spell before the others. */
	elements: ReadonlyArray<SpellElement>;
	/** Whether they carry a shield, which the ones who hold a weapon in both hands do not. */
	shield: boolean;
}

/** The style of each god, with their weapon and their branch; one who worshipped none fights with the sword. */
const STYLES: Readonly<Record<string, Style>> = {
	tyr: { weapon: "long-sword", elements: ["runes"], shield: true },
	athena: { weapon: "spear", elements: ["light"], shield: true },
	neith: { weapon: "bow", elements: ["illusion"], shield: false },
	thor: { weapon: "hammer", elements: ["lightning"], shield: false },
	hermes: { weapon: "dagger", elements: ["wind"], shield: false },
	pollux: { weapon: "cestus", elements: ["fire"], shield: false },
	kagutsuchi: { weapon: "long-sword", elements: ["fire"], shield: false },
	skadi: { weapon: "bow", elements: ["ice"], shield: false },
	illapa: { weapon: "long-sword", elements: ["lightning"], shield: false },
	hecate: { weapon: "fists", elements: ["darkness", "fire"], shield: false },
	shu: { weapon: "spear", elements: ["wind"], shield: false },
	pachamama: { weapon: "scepter", elements: ["earth"], shield: true },
	amaterasu: { weapon: "short-sword", elements: ["light"], shield: true },
	morrigan: { weapon: "short-sword", elements: ["darkness"], shield: false },
	hades: { weapon: "scepter", elements: ["necromancy"], shield: false },
	ogun: { weapon: "heavy-sword", elements: ["earth"], shield: false },
	cernunnos: { weapon: "scepter", elements: ["nature"], shield: false },
	odin: { weapon: "spear", elements: ["runes"], shield: false },
	loki: { weapon: "dagger", elements: ["illusion"], shield: false },
	hephaestus: { weapon: "hammer", elements: ["forge"], shield: false },
	poseidon: { weapon: "trident", elements: ["water"], shield: false },
};

/** The gods of magic, whose followers cast from the beginning of the fight. */
const CASTERS: ReadonlySet<string> = new Set([
	"kagutsuchi",
	"skadi",
	"illapa",
	"hecate",
	"amaterasu",
	"hades",
	"cernunnos",
	"odin",
	"loki",
	"poseidon",
]);

/** How the one who went before fights, by the god the character chose. */
export function styleOf(god: string | null): Style {
	return STYLES[god ?? "tyr"] ?? STYLES["tyr"]!;
}

/**
 * The phases of the last fight: the weapon alone, then a spell between its chains, then everything they
 * know. A follower of a god of magic is one phase ahead in spells.
 */
export function phasesOf(god: string | null): ReadonlyArray<Phase> {
	let { elements, weapon } = styleOf(god);
	let hits = WEAPON_MOVES[weapon] ?? SWORD_CHAIN;
	let known = ([0, 1] as const).flatMap((rank) =>
		elements.map((element, index): Move => {
			let { foe }: Branch = BRANCHES[element];
			let id = `spell-${rank + 1}`;
			return { ...SPELL, ...foe[rank], id: index === 0 ? id : `${id}-${element}` };
		}),
	);
	let ahead = CASTERS.has(god ?? "") ? 1 : 0;
	return [0, 1, 2].map((phase) => {
		let spells = known.slice(0, (phase + ahead) * elements.length);
		let whirl = phase === 2 ? [WHIRL] : [];
		return { manner: "duel", speed: 66 + phase * 5, moves: [...hits, ...spells, ...whirl] };
	});
}

/** The one who went before, as they stand before the door; their god decides the rest. */
export const FORERUNNER: Species = {
	role: "boss",
	stratum: "frozen",
	manner: "duel",
	speed: 66,
	sight: 500,
	power: 2.1,
	protection: 3,
	life: 3,
	shield: 2,
	turn: { shielded: 0.12, bare: 0 },
	patience: { base: 0.35, each: 0 },
	moves: SWORD_CHAIN,
	phases: phasesOf(null),
};
