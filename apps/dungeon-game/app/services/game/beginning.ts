/**
 * How a playthrough begins, one step after another: a god and their way to fight, and then the Guild, which
 * registers the character and gives them what they go down with. Whoever is registered has begun.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellId } from "./magic/spells";
import type { GodId, Job, Progress, HeldItem } from "./types";

import { BELT } from "./balance";
import { addItem } from "./belt";
import { GIFTS } from "./gifts";
import { putItem } from "./inventory";
import { basicJob } from "./jobs";
import { learnFromGod } from "./library";
import { beltRoom } from "./trade";

/** What a new character has to do next: choose a god, or register at the Guild. */
export type Errand = "god" | "guild";

/** What the game points at next: the Guild, the first way down, and the home to rest and pray in. */
export type Goal = Exclude<Errand, "god"> | "dungeon" | "home";

/** What a character has to do before anything else, or null for whoever has already begun. */
export function errandOf({ god, registered }: Pick<Progress, "god" | "registered">): Errand | null {
	if (registered) return null;
	return god === null ? "god" : "guild";
}

/**
 * What the player is pointed at, from the choice of a god until the character has prayed for the first time:
 * from then on they know the whole round of a day, and there is nothing to point at.
 */
export function goalOf(
	progress: Pick<Progress, "attributes" | "deepest" | "god" | "pending" | "registered">,
): Goal | null {
	let errand = errandOf(progress);
	if (errand !== null) return errand === "god" ? null : errand;
	if (Object.values(progress.attributes).some((points) => points > 0)) return null;
	if (progress.deepest === 0) return "dungeon";
	return Object.values(progress.pending).some((points) => points > 0) ? "home" : null;
}

/** One piece of a gift, and where the character finds it. */
export interface GivenPiece {
	item: HeldItem;
	place: "worn" | "bag" | "chest";
}

/** What a god has just given, for the page to show. */
export interface Gift {
	god: GodId;
	/** From the right hand to the left. */
	pieces: GivenPiece[];
	/** The spells learned now. */
	spells: SpellId[];
	/** Whether the god sends the character to register at the Guild, which is still to be done. */
	isSent: boolean;
}

/**
 * Gives the character the gift of their god. Somebody who has yet to register has empty hands, and wears
 * it. Anybody else keeps what they wear, and finds it in the bag, or in the chest when the bag is full.
 */
export function giveGift(progress: Progress, god: GodId): Gift {
	let isNew = !progress.registered;
	let { left, right } = structuredClone(GIFTS[god]);
	let items = [right, left].filter((item) => item !== null);
	if (isNew) progress.gear = { ...progress.gear, right, left };
	let pieces = items.map((item): GivenPiece => {
		if (isNew) return { item, place: "worn" };
		if (putItem(progress, "bag", item)) return { item, place: "bag" };
		progress.chest.items.push(item);
		return { item, place: "chest" };
	});
	return { god, pieces, spells: learnFromGod(progress, god), isSent: isNew };
}

/** What the Guild has just given a new character, for the page to show. */
export interface Welcome {
	potions: number;
	/** The first job, already taken. */
	job: Job;
	/** Whether the character begins below, with their name already in the book of the Guild. */
	isBelow?: boolean;
}

/**
 * Registers the character: from now on they have a bag, the potions of the belt and the day's basic job,
 * already accepted.
 */
export function register(progress: Progress, seed: number): Welcome {
	progress.registered = true;
	let { belt, jobs } = progress;
	let potions = Math.min(BELT.start, beltRoom(progress, "potion"));
	addItem(belt, "potion", potions);
	let job = basicJob(seed, progress);
	progress.jobs = { ...jobs, taken: { ...job, done: 0 }, closed: [...jobs.closed, job.id] };
	return { potions, job };
}
