/**
 * What a hired companion warns of: that a piece is about to break, and that one potion is left. They wait for the
 * room to be quiet, say each thing once, and leave a good while between one warning and the next.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Item, Slot } from "../types";

import { isAwake } from "../foes/state";
import { isWorn } from "../gear";
import { wearsDown } from "../items";

import type { SpokenMoment } from "./voice";

import { WARNINGS } from "./balance";
import { companionsOf } from "./company";
import { isFighting } from "./fight";
import { speak } from "./voice";

/** The places of what can break, armor first. */
const PLACES = ["body", "head", "feet", "left", "right"] as const satisfies ReadonlyArray<Slot>;

/** What the companions know of the character's things on a trip. */
export interface Warnings {
	/** The pieces about to break that somebody already spoke of. */
	told: Set<Item>;
	/** The potions the belt had a moment ago, and whether the last one is still to be told. */
	potions: number;
	isLast: boolean;
	/** Seconds since the last warning. */
	quiet: number;
}

/** What they know as a trip begins. A character who sets out with one potion knows it already. */
export function noWarnings(): Warnings {
	return { told: new Set(), potions: 0, isLast: false, quiet: Infinity };
}

/** The moment that tells of a piece. A shield is told as armor, since it protects too. */
function momentOf(item: Item): SpokenMoment {
	return item.type === "weapon" ? "worn-weapon" : "worn-armor";
}

/** Has one of the companions who are up say something, each in turn. Answers whether one did. */
function tell(game: Game, moment: SpokenMoment): boolean {
	let up = companionsOf(game).filter(({ action }) => action.kind !== "kneel");
	let speaker = up[game.voices.said % Math.max(1, up.length)];
	return speaker !== undefined && speak(game, speaker.mate.who, moment);
}

/** Notes how the potions and the pieces are now, and forgets what was mended, changed or lost. */
function look({ progress, warnings }: Game): Item[] {
	let { potions } = progress.belt;
	if (potions !== 1) warnings.isLast = false;
	else if (warnings.potions > 1) warnings.isLast = true;
	warnings.potions = potions;
	let worn = PLACES.flatMap((slot): Item[] => {
		let item = progress.gear[slot];
		return item !== null && wearsDown(item) && isWorn(item.condition) ? [item] : [];
	});
	for (let item of warnings.told) if (!worn.includes(item)) warnings.told.delete(item);
	return worn;
}

/**
 * Runs the warnings for a step, for a character with a hired companion. The potion goes first, and pieces that are
 * told in the same words are told at once.
 */
export function stepWarnings(game: Game, seconds: number): void {
	if (companionsOf(game).length === 0) return;
	let { room, warnings } = game;
	let worn = look(game);
	warnings.quiet += seconds;
	if (warnings.quiet < WARNINGS.every || isFighting(game) || room.foes.some(isAwake)) return;
	if (warnings.isLast) {
		if (!tell(game, "last-potion")) return;
		warnings.isLast = false;
		warnings.quiet = 0;
		return;
	}
	let next = worn.find((item) => !warnings.told.has(item));
	if (next === undefined) return;
	let moment = momentOf(next);
	if (!tell(game, moment)) return;
	for (let item of worn) if (momentOf(item) === moment) warnings.told.add(item);
	warnings.quiet = 0;
}
