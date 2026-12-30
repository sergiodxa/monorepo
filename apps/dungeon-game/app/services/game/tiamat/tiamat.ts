/**
 * What the room remembers of Tiamat while she fights: how much of her is out, where her circle is, which heads are
 * gone and what is left of her bars. None of it is saved, since whoever leaves finds her as at the start.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Facing, Room, Vector } from "../types";

import type { HeadSpecies } from "./kinds";
import type { Emergence, HeadPose, Spot } from "./poses";

import { STRUCK } from "./balance";
import { TIAMAT_HEADS } from "./kinds";
import { headSpot, viewOf } from "./poses";

/** One of her heads as a foe. */
export type HeadFoe = Foe & { species: HeadSpecies };

/** What she is doing: coming out, fighting, sinking to open her circle elsewhere, or being carried away asleep. */
export type TiamatStage = "rises" | "fights" | "sinks" | "falls";

/** Her fight. Times are seconds and places are pixels of the room. */
export interface Tiamat {
	phase: Emergence;
	stage: TiamatStage;
	/** Since the stage began, and how long it lasts; a fight lasts until something ends it. */
	time: number;
	length: number;
	/** The middle of her circle, and of her feet once she is out whole. */
	at: Vector;
	facing: Facing;
	/** Her heads in the order of {@link TIAMAT_HEADS}, the ones that fell too. */
	heads: ReadonlyArray<HeadFoe>;
	/** The heads that have fallen asleep and are gone, in the order they fell. */
	asleep: HeadSpecies[];
	/** The ones that still show as they vanish, by their place among the five, with the seconds since they fell. */
	vanishing: { index: number; time: number }[];
	/** The life left of the bar all of her heads share, and whether a hit has just emptied it. */
	bar: number;
	isSpent: boolean;
	/** The head that attacked last, or null before the first, and how many attacks she has made in this place. */
	last: number | null;
	attacks: number;
	/** Seconds until another head may attack, and until her claws may strike again. */
	wait: number;
	claws: number;
	/** Seconds since her claws began their last blow, or null for one that is over. */
	clawing: number | null;
	/** How far she has walked, for the drawing of her steps. */
	walked: number;
	/** Seconds the character has been on a side she does not face. */
	turning: number;
}

/** Whether a head has gone to sleep. */
export function isAsleep({ asleep }: Pick<Tiamat, "asleep">, index: number): boolean {
	return asleep.includes(TIAMAT_HEADS[index]!);
}

/** The heads still awake, with their place among the five. */
export function awake(tiamat: Pick<Tiamat, "asleep" | "heads">): { foe: HeadFoe; index: number }[] {
	return tiamat.heads.flatMap((foe, index) => (isAsleep(tiamat, index) ? [] : [{ foe, index }]));
}

/** Whether a head is about to strike or striking. */
export function isAttacking({ action }: Foe): boolean {
	return action.kind === "windup" || (action.kind === "act" && action.move !== "roar");
}

/** The pose of one of her heads now; one that vanishes hangs low. */
export function headPose(tiamat: Tiamat, index: number): HeadPose {
	if (isAsleep(tiamat, index)) return "tired";
	let { action } = tiamat.heads[index]!;
	switch (action.kind) {
		case "windup":
			return "signal";
		case "act":
			return action.move === "roar" ? "rest" : "strike";
		case "stagger":
			return action.length >= 1 ? "tired" : "hurt";
		case "rest":
			return action.time < STRUCK ? "strike" : "tired";
		default:
			return "rest";
	}
}

/** The head her crown is over: the one about to strike, or the one that did last. */
export function crowned(tiamat: Tiamat): number | null {
	let heads = awake(tiamat);
	let ready = heads.filter(({ foe }) => foe.action.kind === "windup");
	let soonest = ready.sort((one, other) => other.foe.action.time - one.foe.action.time)[0];
	if (soonest !== undefined) return soonest.index;
	let { last } = tiamat;
	return heads.some(({ index }) => index === last) ? last : (heads[0]?.index ?? null);
}

/** Where one of her heads is headed, from her feet. */
export function spotOf(tiamat: Tiamat, index: number, pose = headPose(tiamat, index)): Spot {
	return headSpot({ phase: tiamat.phase, view: viewOf(tiamat.facing) }, index, pose);
}

/** What is left of each of her three bars, from 1 to 0, and of the part of each head in the last one. */
export function barsOf(tiamat: Tiamat): { bars: number[]; parts: number[] } {
	let { heads, phase } = tiamat;
	let whole = heads[0]!.mind!.whole;
	let left = Math.max(0, tiamat.bar / whole);
	return {
		bars: [0, 1, 2].map((bar) => {
			if (bar === phase && phase < 2) return left;
			return bar < phase ? 0 : 1;
		}),
		parts: heads.map((foe, index) => {
			if (phase < 2) return 1;
			return isAsleep(tiamat, index) ? 0 : Math.max(0, foe.life / foe.mind!.whole);
		}),
	};
}

/** Tiamat in a room, or null in every other one and while she sleeps. */
export function tiamatIn({ tiamat }: Room): Tiamat | null {
	return tiamat ?? null;
}
