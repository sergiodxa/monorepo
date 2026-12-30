/**
 * The companions along a trip: they go in with the character, come out of each door beside them, make the
 * bosses they meet tougher, and wait in a saved trip as they were.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Companion, Escorted } from "../allies/state";
import type { Game } from "../engine";
import type { PersonId, Vector } from "../types";

import { placeBeside } from "../allies/company";
import { isBoss } from "../foes/bosses";
import { mindOf } from "../foes/mind";
import { isBlocked } from "../movement";
import { hasGuard } from "../reach";
import { DEPTHS } from "../world/balance";
import { hasSafeZone, isCity, stratumOf } from "../world/strata";

import type { CompanionId } from "./cast";

import { BOSS_LIFE } from "./balance";
import { createCompanion } from "./mate";
import { speak, speakUp } from "./voice";

/** Somebody on their own feet as a saved trip keeps them. */
export interface SavedCompanion<Who extends PersonId = CompanionId> extends Vector {
	who: Who;
	/** What is left of their life, from 1 to 0. */
	life: number;
	wasHelped?: boolean | undefined;
	/** Seconds they have been on their knees, for somebody who is. */
	knelt?: number | undefined;
}

/** The companions beside the character now, which leaves out whoever only fights in the same room. */
export function companionsOf({ allies }: Pick<Game, "allies">): Companion[] {
	return allies.filter(
		(one): one is Companion => one.kind === "companion" && one.mate.met === undefined,
	);
}

/** Has everybody hired go in with the character as a trip begins, before any ally. */
export function joinCompanions(game: Game): void {
	for (let { who } of game.progress.company.hired) joinCompanion(game, who);
}

/** Has somebody go with the character from where they are. */
export function joinCompanion(game: Game, who: CompanionId): void {
	let { hero, progress, seed } = game;
	let ally = createCompanion(who, hero, `${seed}/${progress.day}`, progress.god);
	game.allies = [...game.allies, ally];
	game.emit("companion-joined", ally, { who });
}

/** Has the one who went before say something of a place only they remember, when they are there and up. */
function rememberAloud(game: Game, moment: "camp" | "door"): boolean {
	let ally = companionsOf(game).find(({ mate }) => mate.who === "noa");
	return ally !== undefined && ally.action.kind !== "kneel" && speak(game, "noa", moment);
}

/** Says something of a place the first time the companions see one like it on this trip. */
export function lookAround(game: Game): void {
	if (game.allies.every(({ mate }) => mate === null)) return;
	let { styles } = game.voices;
	let { floor, progress, seed } = game;
	let { style } = stratumOf(seed, floor, progress.world);
	let isNew = !styles.has(style);
	let isFirst = styles.size === 0;
	styles.add(style);
	if (floor === DEPTHS.last && rememberAloud(game, "door")) return;
	if (isFirst) speakUp(game, "joined");
	if (isNew) speakUp(game, "style", { style });
	if (hasSafeZone(floor) || isCity(floor)) rememberAloud(game, "camp");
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
	return companionsOf(game).map((ally) => ({ who: ally.mate.who, ...describeBody(ally) }));
}

/** What a save keeps of the body of somebody on their own feet. */
export function describeBody({
	action,
	life,
	mate,
	x,
	y,
}: Companion | Escorted): Omit<SavedCompanion, "who"> {
	return {
		life,
		x,
		y,
		...(mate.wasHelped ? { wasHelped: true } : {}),
		...(action.kind === "kneel" ? { knelt: action.time } : {}),
	};
}

/** Leaves somebody as a save says they were. */
export function restoreBody(
	ally: Companion | Escorted,
	{ knelt, life, wasHelped }: Omit<SavedCompanion, "who">,
): void {
	ally.life = Math.min(1, life);
	ally.mate.wasHelped = wasHelped === true;
	if (knelt !== undefined) ally.action = { kind: "kneel", time: knelt };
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
		let ally = createCompanion(who, spot, `${seed}/${progress.day}`, progress.god);
		game.allies.push(ally);
		if (kept !== undefined) restoreBody(ally, kept);
	}
	faceBoss(game);
}
