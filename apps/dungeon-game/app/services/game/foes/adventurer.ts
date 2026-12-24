/**
 * Those who fight by the character's own rules: the fallen adventurers, and the one who went before.
 * They chain hits, spend stamina, raise a shield, roll and drink. The last one masters the style of the
 * god the character chose.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WeaponKind } from "../types";

import type { Move, SlamMove, ShotMove } from "./moves";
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

/** The weapons the one who went before can master, each with its chain or its shots. */
const WEAPON_MOVES: Partial<Record<WeaponKind, ReadonlyArray<Move>>> = {
	"long-sword": SWORD_CHAIN,
	spear: chain(
		3,
		{ reach: 46, arc: 0.4, windup: 0.44, quick: 0.3, cost: 13, step: 60 },
		{ power: 1.6, arc: 0.4, windup: 0.46 },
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
		{ reach: 34, arc: 1.3, windup: 0.62, quick: 0.5, cost: 24, step: 90 },
		{ power: 1.5, arc: Math.PI, windup: 0.66 },
	),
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

/** The numbers every spell shares. */
const SPELL = { windup: 0.7, rest: 0.7, cost: 16, range: { from: 40, to: 260 } } as const;

/** A basic spell and an advanced one of each element, the second learned for the later phases. */
const SPELLS: Readonly<Record<"fire" | "ice" | "lightning", readonly [ShotMove, SlamMove]>> = {
	fire: [
		{
			...SPELL,
			id: "spell-1",
			kind: "shoot",
			shot: "fire",
			speed: 165,
			cooldown: 2.5,
			effects: { burn: 2 },
		},
		{
			...SPELL,
			id: "spell-2",
			kind: "slam",
			mark: "fire",
			at: "self",
			shape: "line",
			windup: 0.95,
			radius: 15,
			count: 6,
			gap: 0.09,
			apart: 27,
			lasts: 1.4,
			cooldown: 6,
			effects: { burn: 2 },
		},
	],
	ice: [
		{
			...SPELL,
			id: "spell-1",
			kind: "shoot",
			shot: "ice",
			speed: 185,
			count: 3,
			spread: 0.36,
			cooldown: 2.5,
			effects: { slow: 2 },
		},
		{
			...SPELL,
			id: "spell-2",
			kind: "slam",
			mark: "ice",
			at: "hero",
			shape: "ring",
			windup: 0.95,
			radius: 17,
			count: 6,
			gap: 0,
			apart: 38,
			cooldown: 6,
			effects: { slow: 2.5 },
		},
	],
	lightning: [
		{ ...SPELL, id: "spell-1", kind: "shoot", shot: "bolt", speed: 230, cooldown: 2.5 },
		{
			...SPELL,
			id: "spell-2",
			kind: "slam",
			mark: "shock",
			at: "hero",
			shape: "chase",
			windup: 0.85,
			radius: 17,
			count: 4,
			gap: 0.45,
			cooldown: 6,
		},
	],
};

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
	weapon: WeaponKind;
	element: keyof typeof SPELLS;
	/** Whether they carry a shield, which the ones who hold a weapon in both hands do not. */
	shield: boolean;
}

/** The style of each god; one who worshipped none fights with the sword. */
const STYLES: Readonly<Record<string, Style>> = {
	tyr: { weapon: "long-sword", element: "lightning", shield: true },
	athena: { weapon: "spear", element: "lightning", shield: true },
	neith: { weapon: "bow", element: "ice", shield: false },
	thor: { weapon: "hammer", element: "lightning", shield: false },
	hermes: { weapon: "dagger", element: "lightning", shield: false },
	pollux: { weapon: "cestus", element: "fire", shield: false },
	kagutsuchi: { weapon: "long-sword", element: "fire", shield: false },
	skadi: { weapon: "long-sword", element: "ice", shield: false },
	illapa: { weapon: "long-sword", element: "lightning", shield: false },
};

/** The gods of magic, whose followers cast from the beginning of the fight. */
const CASTERS: ReadonlySet<string> = new Set(["kagutsuchi", "skadi", "illapa"]);

/** How the one who went before fights, by the god the character chose. */
export function styleOf(god: string | null): Style {
	return STYLES[god ?? "tyr"] ?? STYLES["tyr"]!;
}

/**
 * The phases of the last fight: the weapon alone, then a spell between its chains, then everything they
 * know. A follower of a god of magic is one phase ahead in spells.
 */
export function phasesOf(god: string | null): ReadonlyArray<Phase> {
	let { element, weapon } = styleOf(god);
	let hits = WEAPON_MOVES[weapon] ?? SWORD_CHAIN;
	let [basic, advanced] = SPELLS[element];
	let ahead = CASTERS.has(god ?? "") ? 1 : 0;
	return [0, 1, 2].map((phase) => {
		let spells = [basic, advanced].slice(0, phase + ahead);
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
