/**
 * The companions along a trip: they go in with the character, come out of each door beside them, make the
 * bosses they meet tougher, and wait in a saved trip as they were.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Companion } from "../allies/state";
import type { Game } from "../engine";
import type { GuildmateId } from "../guildmates/cast";
import type { Vector } from "../types";

import { placeBeside } from "../allies/company";
import { isBoss } from "../foes/bosses";
import { mindOf } from "../foes/mind";
import { isBlocked } from "../movement";
import { hasGuard } from "../reach";
import { stratumOf } from "../world/strata";

import { BOSS_LIFE } from "./balance";
import { createCompanion } from "./mate";
import { speakUp } from "./voice";

/** A companion as a saved trip keeps them. */
export interface SavedCompanion extends Vector {
	who: GuildmateId;
	/** What is left of their life, from 1 to 0. */
	life: number;
	wasHelped?: boolean | undefined;
	/** Seconds they have been on their knees, for somebody who is. */
	knelt?: number | undefined;
}

/** The companions beside the character now. */
export function companionsOf({ allies }: Pick<Game, "allies">): Companion[] {
	return allies.filter((one): one is Companion => one.kind === "companion");
}

/** Has everybody hired go in with the character as a trip begins, before any ally. */
export function joinCompanions(game: Game): void {
	let { hero, progress, seed } = game;
	for (let { who } of progress.company.hired) {
		let ally = createCompanion(who, hero, `${seed}/${progress.day}`);
		game.allies = [...game.allies, ally];
		game.emit("companion-joined", ally, { who });
	}
}

/** Says something of a place the first time the companions see one like it on this trip. */
export function lookAround(game: Game): void {
	if (companionsOf(game).length === 0) return;
	let { styles } = game.voices;
	if (styles.size === 0) speakUp(game, "joined");
	let { style } = stratumOf(game.seed, game.floor, game.progress.world);
	if (!styles.has(style)) speakUp(game, "style", { style });
	styles.add(style);
}

/** Gives the boss of the room more life for each companion who comes in, and only once for each. */
export function faceBoss(game: Game): void {
	let company = companionsOf(game).length;
	if (company === 0 || !hasGuard(game.room)) return;
	let isNew = false;
	for (let foe of game.room.foes) {
		let mind = mindOf(foe);
		if (!isBoss(foe.species) || company <= mind.faced) continue;
		let more = (1 + BOSS_LIFE * company) / (1 + BOSS_LIFE * mind.faced);
		foe.life *= more;
		mind.life *= more;
		mind.whole *= more;
		mind.faced = company;
		isNew = true;
	}
	if (isNew) speakUp(game, "boss");
}

/** What a save keeps of the companions. */
export function describeCompanions(game: Pick<Game, "allies">): SavedCompanion[] {
	return companionsOf(game).map(({ action, life, mate, x, y }) => ({
		who: mate.who,
		life,
		x,
		y,
		...(mate.wasHelped ? { wasHelped: true } : {}),
		...(action.kind === "kneel" ? { knelt: action.time } : {}),
	}));
}

/**
 * Brings back the companions of a saved trip. Whoever is hired and not in it, as in a save from before
 * they fought, is whole beside the character.
 */
export function restoreCompanions(game: Game, saved: ReadonlyArray<SavedCompanion>): void {
	let { hero, progress, seed } = game;
	for (let [index, { who }] of progress.company.hired.entries()) {
		let kept = saved.find((one) => one.who === who);
		let spot = kept !== undefined && !isBlocked(game, kept) ? kept : placeBeside(game, hero, index);
		let ally = createCompanion(who, spot, `${seed}/${progress.day}`);
		game.allies.push(ally);
		if (kept === undefined) continue;
		ally.life = Math.min(1, kept.life);
		ally.mate.wasHelped = kept.wasHelped === true;
		if (kept.knelt !== undefined) ally.action = { kind: "kneel", time: kept.knelt };
	}
	faceBoss(game);
}
