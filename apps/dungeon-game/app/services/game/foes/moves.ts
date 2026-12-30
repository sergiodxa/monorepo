/**
 * The attacks a foe can be given, as data: a run, a shot, a blow around it, a slam on the floor, a dive
 * out of reach, a call. Each has a signal, a cost in stamina and a pause, so a species only lists them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ArrowLook, FoeSpecies } from "../types";
import type { HitEffects } from "../weapons/effects";
import type { LeavingKind } from "../world/leavings";

import type { MarkKind } from "./mind";

/** What every attack has. Times are seconds and distances are art pixels. */
interface MoveBase {
	/** Its name, unique within its species, which the page can pick a drawing by. */
	id: string;
	/** The signal before it lands. */
	windup: number;
	/** The pause after it. */
	rest: number;
	/** The stamina it spends. */
	cost: number;
	/** The distances it is used from. */
	range: { from: number; to: number };
	/** Multiplies the power of the species; a missing one is the plain power. */
	power?: number;
	effects?: HitEffects;
	/** Seconds before it can be used again. */
	cooldown?: number;
	/** Whether it also works with a wall in between. */
	blind?: boolean;
	/** The attack that follows it without a pause while there is stamina, with its own signal. */
	next?: string;
	/** Whether it is only ever used as the next of another. */
	follow?: boolean;
	/** For one that throws its weapon: whether it needs it in its hand, or only does this without it. */
	hands?: "full" | "empty";
}

/** A run in a straight line that hits whoever is in the way. */
export interface RunMove extends MoveBase {
	kind: "run";
	time: number;
	speed: number;
	/** How close it has to pass to hit. */
	touch?: number;
	/** Seconds it lies stunned after running into something solid. */
	stun?: number;
	/** Whether it breaks the pillars it runs into. */
	breaks?: boolean;
	/** Whether it only runs along a row or a column. */
	straight?: boolean;
	/** What it leaves on the floor behind it, and for how long. */
	trail?: { kind: MarkKind; lasts: number; radius: number };
}

/** One or several shots. */
export interface ShotMove extends MoveBase {
	kind: "shoot";
	shot: ArrowLook;
	speed: number;
	/** Whether a thin line shows where it will go while it aims. */
	shows?: boolean;
	/** How many at once, and the angle between them in radians. */
	count?: number;
	spread?: number;
	/** How many times it fires, and the seconds between them. */
	times?: number;
	gap?: number;
}

/** A blow of a weapon, a tail or a jaw that covers an arc in front, or all around. */
export interface SweepMove extends MoveBase {
	kind: "sweep";
	reach: number;
	/** Half of the arc it covers, in radians. */
	arc: number;
	/** How long the blow lasts, and the speed of the step that goes with it. */
	time: number;
	step?: number;
}

/** Blows that land on marked places of the floor. */
export interface SlamMove extends MoveBase {
	kind: "slam";
	mark: MarkKind;
	/** Where the first lands: on itself, or on the character. */
	at: "self" | "hero";
	radius: number;
	/** How many land, and the seconds between them. */
	count?: number;
	gap?: number;
	/** How the rest are placed: a line toward the character, a ring around, on the character again, or a line that turns over the floor. */
	shape?: "line" | "ring" | "chase" | "swath";
	/** For a swath, how many lines it lands one after another, and the angle between them in radians. */
	lines?: number;
	turns?: number;
	/** The distance between them. */
	apart?: number;
	/** How much wider each one is than the one before, which opens a line into a cone. */
	widens?: number;
	lasts?: number;
	/** What stays on the floor where each one lands, and for how many seconds. */
	leaves?: { kind: LeavingKind; lasts: number };
}

/**
 * Goes out of reach, and comes back on top of a mark that follows the character: out of the ground, down from
 * the ceiling, or out of a wall beside them.
 */
export interface DiveMove extends MoveBase {
	kind: "dive";
	mark: MarkKind;
	/** How long it is out of reach. */
	time: number;
	/** How far its landing hits; zero for one that only comes out there and hurts nobody by it. */
	radius: number;
	/** Whether it comes out of the wall or the pillar nearest to the character, or on the far side of the room, instead of under them. */
	at?: "wall" | "away";
	/** The speed it goes under the floor at, from where it went in; without one it comes out anywhere. */
	travels?: number;
}

/**
 * Throws something in an arc, which lies with its fuse lit before it bursts, or a weapon that flies straight and
 * comes back. Either can be hit back at it.
 */
export interface ThrowMove extends MoveBase {
	kind: "throw";
	/** Seconds in the air; a weapon that comes back goes at a speed of its own. */
	flies: number;
	/** Seconds it lies on the floor before it bursts. */
	fuse?: number;
	/** How high it goes. */
	height?: number;
	radius: number;
	comes?: boolean;
}

/** Holds still with its guard up for a moment, and answers a blow from its front with another attack. */
export interface PoiseMove extends MoveBase {
	kind: "poise";
	time: number;
	/** The attack it answers with. */
	answer: string;
}

/** Brings others, strengthens those already there, or mends them. */
export interface CallMove extends MoveBase {
	kind: "call";
	time: number;
	/** Who comes. */
	brings?: ReadonlyArray<FoeSpecies>;
	/** How many times it can bring others in a fight. */
	most?: number;
	/** The most foes a room can hold for it to call more. */
	crowd?: number;
	/** Seconds the others are roused for. */
	rouses?: number;
	/** The attack that the others who have it begin at once, all together. */
	orders?: string;
	/** The share of armor and shield it gives back to the others. */
	mends?: number;
	/** Whether it is used only by one that is alone, or only by one that has company. */
	when?: "alone" | "together";
}

/** Any attack. */
export type Move =
	| RunMove
	| ShotMove
	| SweepMove
	| SlamMove
	| DiveMove
	| CallMove
	| ThrowMove
	| PoiseMove;
