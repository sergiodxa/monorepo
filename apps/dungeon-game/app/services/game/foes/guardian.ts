/**
 * The guardian of a cleared floor: a giant of stone and crystal the dungeon makes on the spot. It has the
 * same slow blows everywhere, and one attack that belongs to the stratum it was made of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, FoeSpecies } from "../types";

import { isRoaming } from "../styles/monsters";

import type { Move } from "./moves";
import type { Species, StratumId } from "./species";

import { isWanderer } from "./wanderers";

/** What it does wherever it is made: a wide arm, a stamp for whoever stays close, and stones for the rest. */
const SHARED = [
	{
		id: "arm",
		kind: "sweep",
		windup: 0.75,
		rest: 1.1,
		cost: 24,
		range: { from: 0, to: 48 },
		reach: 44,
		arc: 1.35,
		time: 0.26,
		step: 70,
	},
	{
		id: "stamp",
		kind: "slam",
		mark: "slam",
		at: "self",
		windup: 1,
		rest: 1.5,
		cost: 30,
		range: { from: 0, to: 52 },
		blind: true,
		radius: 46,
		cooldown: 4,
	},
	{
		id: "shards",
		kind: "shoot",
		shot: "stone",
		windup: 0.85,
		rest: 1.2,
		cost: 28,
		range: { from: 56, to: 230 },
		speed: 135,
		count: 5,
		spread: 0.3,
	},
] as const satisfies ReadonlyArray<Move>;

/** What every attack of a stratum shares: it comes first, and then not again for a while. */
const OWN = {
	kind: "slam",
	windup: 0.95,
	rest: 1.4,
	cost: 34,
	range: { from: 0, to: 230 },
	blind: true,
	cooldown: 7,
} as const;

/** The attack that belongs to each stratum. */
const OF_STRATUM = {
	/** The ceiling comes down after the character, one step behind another. */
	caves: {
		...OWN,
		id: "cave-in",
		mark: "rubble",
		at: "hero",
		shape: "chase",
		radius: 16,
		count: 3,
		gap: 0.6,
		power: 0.7,
	},
	/** Roots close around them, and hold whoever goes through. */
	forest: {
		...OWN,
		id: "thicket",
		mark: "roots",
		at: "hero",
		shape: "ring",
		radius: 17,
		count: 7,
		apart: 36,
		lasts: 2.6,
		power: 0.7,
		effects: { slow: 1 },
	},
	/** A current runs through the water around it and stays there, so whoever is close has to leave. */
	ruins: {
		...OWN,
		id: "current",
		mark: "shock",
		at: "self",
		shape: "ring",
		radius: 17,
		count: 10,
		apart: 30,
		lasts: 1.6,
		power: 0.7,
		effects: { slow: 1 },
	},
	/** The floor opens in a line toward them, and goes on burning. */
	forge: {
		...OWN,
		id: "vein",
		mark: "fire",
		at: "self",
		shape: "line",
		radius: 15,
		count: 7,
		gap: 0.1,
		apart: 25,
		lasts: 2.6,
		power: 0.8,
		effects: { burn: 1.5 },
	},
	/** Ice comes up under them all at once, so the way out has to be soon. */
	frozen: {
		...OWN,
		id: "frost",
		mark: "ice",
		at: "hero",
		radius: 26,
		count: 1,
		power: 0.8,
		effects: { slow: 1.5 },
	},
} as const satisfies Readonly<Record<StratumId, Move>>;

/** The attacks of the guardian of a stratum. */
export function guardianMoves(stratum: StratumId): ReadonlyArray<Move> {
	return [OF_STRATUM[stratum], ...SHARED];
}

/** The numbers of a guardian, with the attacks of every stratum; the one on a floor has only its own. */
export const GUARDIAN: Species = {
	role: "guardian",
	stratum: "caves",
	manner: "approach",
	speed: 34,
	sight: 92,
	power: 1.6,
	protection: 2,
	life: 11,
	patience: { base: 0.4, each: 0 },
	moves: [...Object.values(OF_STRATUM), ...SHARED],
};

/** Whether a species is the guardian. */
export function isGuardian(species: FoeSpecies): species is "guardian" {
	return species === "guardian";
}

/** Whether there is only ever one of a species, which braces itself against hits until it rests. */
export function isLone(species: FoeSpecies): boolean {
	return isGuardian(species) || isWanderer(species);
}

/** Makes a guardian one of a stratum, in its colors and with its attack. */
export function makeOf(foe: Foe, stratum: StratumId): Foe {
	foe.stratum = stratum;
	foe.moves = guardianMoves(stratum);
	return foe;
}

/** Whether a species belongs to no stratum: it is one of a kind, or it turns up on floors of any of them. */
export function isHomeless(species: FoeSpecies): boolean {
	return isLone(species) || isRoaming(species);
}
