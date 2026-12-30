/**
 * What a foe has in its head besides the action it is doing: whether it hides, the phase of its fight,
 * and the places on the floor its attacks are about to land on. The page draws the marks and the hidden.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Teammate } from "../allies/state";
import type { CompanionId } from "../companions/cast";
import type { BarLimits } from "../kings/reign";
import type { Busy, Hunt } from "../life/state";
import type { SpellId } from "../magic/spells";
import type { Foe, FoeAction, Vector } from "../types";
import type { HitEffects } from "../weapons/effects";
import type { LeavingKind } from "../world/leavings";

import { BOSS_BAR } from "../balance";

/** What a mark on the floor looks like. */
export type MarkKind =
	| "slam"
	| "rubble"
	| "roots"
	| "shock"
	| "fire"
	| "venom"
	| "web"
	| "snare"
	| "ice"
	| "bite"
	| "wave"
	| "shade"
	| "beam"
	| "burst";

/** A place an attack is about to land on, or that goes on hurting after it has. */
export interface Mark extends Vector {
	kind: MarkKind;
	radius: number;
	/** Seconds since it showed up. */
	time: number;
	/** The moment it lands; until then it is only a warning. */
	lands: number;
	/** Seconds it stays after landing; zero for one that hits once. */
	lasts: number;
	power: number;
	effects: HitEffects | null;
	/** Whether it goes with a signal, and disappears when that is broken. */
	tied: boolean;
	/** Whether it moves with the character until the last part of the signal. */
	follows: boolean;
	/** Whether only a foe comes out of it, so it hits nobody. */
	isWay?: boolean;
	/** Whether only its edge hurts, as it grows from its middle to its radius. */
	isRing?: boolean;
	/** Whether it goes along the walls nearest to the character. */
	hugs?: boolean;
	/** What it leaves on the floor where it lands, and for how many seconds. */
	leaves?: { kind: LeavingKind; lasts: number };
	/** The speed it goes at, for the crack over one that travels under the floor. */
	speed?: number;
}

/** Something a trait makes a foe do standing still, and the places it will come out at. */
export interface Rite {
	kind: "call" | "shadow";
	spots: ReadonlyArray<Vector>;
	time: number;
	lasts: number;
	/** The action it stands still with; any other means that the rite was broken. */
	doing: FoeAction;
}

/** What the blow of a deceived foe does to another one it lands on, by the spell that deceived it. */
export interface Stray {
	power: number;
	bite: number;
	spell: SpellId;
}

/** What a foe remembers between steps. */
export interface FoeMind {
	/** Whether it waits out of sight; the page draws only a sign of it. */
	hidden: boolean;
	/** The phase of its fight, from 0; always 0 for a species with one way of fighting. */
	phase: number;
	/** The phase a boss with a life bar changes to at half of it. */
	second: 1 | 2;
	/** Its life when the fight began. */
	whole: number;
	/** Whether it is between two phases, when nothing wounds it. */
	turning: boolean;
	/** Whether it holds its shield up, for those that choose when. */
	guarding: boolean;
	marks: Mark[];
	/** Seconds until each move can be used again. */
	cooldowns: Map<string, number>;
	/** Attacks begun so far, which decides the next one. */
	attacks: number;
	/** How many times it has called others. */
	calls: number;
	/** Seconds left stronger and faster, after a caller's song. */
	roused: number;
	/** Seconds left without seeing the character, for one inside a mist. */
	lost: number;
	/** Seconds spent running away. */
	fleeing: number;
	/** Seconds until something other than a wound can stun it again. */
	steady: number;
	/** Whether it is up where no blow of a weapon in the hand reaches, only what flies. */
	raised: boolean;
	/** Where its attacks start on the floor, for one that strikes away from where it waits. */
	mouth: Vector | null;
	/** The way it circles the character: 1 or -1. */
	way: number;
	/** Seconds its shield stays up after the last threat. */
	held: number;
	potions: number;
	/** How many times what it is doing has already hit, or shot. */
	struck: number;
	/** What every hit on it is divided by, which grows below the first stratum. */
	toughness: number;
	/** What its life bar loses at most, for one that has it. */
	limits: BarLimits;
	/** Its protection when it is not open, and its armor's condition at the end of the last step. */
	protection: number;
	condition: number;
	/** Its life and its action at the end of the last step, to notice what the character did to it. */
	life: number;
	doing: FoeAction | null;
	/** What multiplies its walk, for one that something of the fight makes faster or slower. */
	haste: number;
	/** What multiplies the power of its attacks, for one that grows weaker as the fight goes on. */
	force: number;
	/** Whether it has already split or turned to ashes, which it does once. */
	hasFallen: boolean;
	/** Whether it has given up. */
	beaten: boolean;
	/** What a trait has it doing right now, whether it has already called others, the seconds until its next step through the shadows, and how far it had walked at its last flame. */
	rite: Rite | null;
	hasCalled: boolean;
	lurks: number;
	trailed: number;
	/** The ally it goes for, or null for the character. */
	quarry: Teammate | null;
	/** Its confusion: the seconds left, the foe it goes for, what its blows do to the others,
	 * and the seconds it is left stunned as it ends. */
	confused: { left: number; at: Foe | null; blows: Stray; dizzy: number } | null;
	/** Its fear: the seconds left, whether it leaves its armor open, and whether it passes to others. */
	afraid: { left: number; isBare: boolean; spreads: boolean } | null;
	/** The stone it is made of: the seconds left, the power its pieces fly with, and the seconds it is slow after it. */
	stone: { left: number; shards: number; slows: number } | null;
	/** Seconds until it can turn to stone again. */
	supple: number;
	/** Seconds until a great foe can hesitate again. */
	firm: number;
	/** Seconds until the character's gear answers its blows on allies again, and until that can stun it. */
	answered: { any: number; stun: number };
	/** The opening a companion left in it: the seconds left, the ones it had, and who did. */
	opened: { left: number; lasts: number; by: CompanionId } | null;
	/** Whether the fire or the poison on it is a companion's, so none of it counts as the character's. */
	isAiledByMate: boolean;
	/** Whether that companion is somebody met below, whose falls are their own. */
	isAiledByOther?: boolean;
	/** How many companions its life already counts. */
	faced: number;
	/** Seconds left turned to gold, those left dancing and those left frozen. */
	gilded: number;
	dancing: number;
	frozen: number;
	/** Seconds left without leaving the place it stands on. */
	bound: number;
	/** What it does until it notices the character: something of its own, or its side of a hunt. */
	busy: Busy | null;
	hunt: Hunt | null;
}

/** A mind with nothing in it yet. */
export function createMind(
	foe: Pick<Foe, "life" | "armor">,
	{
		hidden = false,
		limits = BOSS_BAR,
		toughness = 1,
	}: Partial<Pick<FoeMind, "hidden" | "limits" | "toughness">> = {},
): FoeMind {
	return {
		hidden,
		toughness,
		limits,
		phase: 0,
		second: 1,
		whole: foe.life,
		turning: false,
		guarding: false,
		marks: [],
		cooldowns: new Map(),
		attacks: 0,
		calls: 0,
		roused: 0,
		lost: 0,
		fleeing: 0,
		steady: 0,
		raised: false,
		mouth: null,
		way: 1,
		held: 0,
		potions: 0,
		struck: 0,
		protection: foe.armor.protection,
		condition: 1,
		life: foe.life,
		doing: null,
		haste: 1,
		force: 1,
		hasFallen: false,
		beaten: false,
		rite: null,
		hasCalled: false,
		lurks: 0,
		trailed: 0,
		quarry: null,
		confused: null,
		afraid: null,
		stone: null,
		supple: 0,
		firm: 0,
		answered: { any: 0, stun: 0 },
		opened: null,
		isAiledByMate: false,
		faced: 0,
		gilded: 0,
		dancing: 0,
		frozen: 0,
		bound: 0,
		busy: null,
		hunt: null,
	};
}

/** The mind of a foe, which one made without it gets the first time it is needed. */
export function mindOf(foe: Foe): FoeMind {
	foe.mind ??= createMind(foe);
	return foe.mind;
}
