/**
 * The adventurer who goes down one morning and does not come back: which one it is by the seed, the quiet
 * room they wait in, how long they can wait, and both ends. The character helps them with a potion, or
 * arrives late and brings home what is left. Every question about them is answered here from the save.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { AdventurerId } from "../economy/state";
import type { Game } from "../engine";
import type { Progress, Room } from "../types";
import type { WorldFixture } from "../world/types";

import { LOST } from "../balance";
import { isResting } from "../companions/board";
import { isHired } from "../companions/state";
import { ADVENTURERS } from "../economy/state";
import { furnishFloor } from "../floors";
import { thankInn } from "../inn";
import { noteHelped } from "../neighborhood/feast";
import { moveReputation } from "../reputation";
import { hasBoss, hasSafeZone, isCity } from "../world/strata";

import type { GuildmateId } from "./cast";

import { othersBelow } from "./others/state";
import { findQuietSpot } from "./quiet";
import { chaptersHeard, chosenBy, hearChapter } from "./stories";

/** What is known about whoever did not come back: they are missing, they were brought home, or they died. */
export type Fate = "missing" | "saved" | "gone";

/** Whoever stays with each of them in their thoughts, and knows the floor they went to. */
export const FRIENDS = {
	"adventurer-1": "adventurer-2",
	"adventurer-5": "adventurer-4",
	"adventurer-7": "adventurer-6",
	"adventurer-9": "adventurer-3",
} as const satisfies Partial<Record<GuildmateId, GuildmateId>>;

/** What everybody knows of the one who did not come back, or null while nobody is lost. */
export function fateOf({
	day,
	guildmates: { lost },
}: Pick<Progress, "day" | "guildmates">): Fate | null {
	if (lost === null) return null;
	if (lost.end !== null) return lost.end;
	return day >= lost.until + LOST.mourned ? "gone" : "missing";
}

/** Whoever is nowhere to be met today. One who was helped rests until the next morning. */
export function absentToday(progress: Pick<Progress, "day" | "guildmates">): GuildmateId | null {
	let { lost } = progress.guildmates;
	if (lost === null || (lost.end === "saved" && progress.day > lost.ended)) return null;
	return lost.who;
}

/** The one who brings news that is absent today, whose part the others take. */
export function absentNews(progress: Pick<Progress, "day" | "guildmates">): AdventurerId[] {
	let absent = absentToday(progress);
	return ADVENTURERS.filter((id) => id === absent);
}

/** Whether they are still alive for whoever arrives today. */
function isWaiting({ day, guildmates: { lost } }: Pick<Progress, "day" | "guildmates">): boolean {
	return lost !== null && lost.end === null && day < lost.until;
}

/** What waits in a room of a floor: the one who is hurt, what is left of them, or null. */
export function lostIn(
	{ floor, progress }: Pick<Game, "floor" | "progress">,
	{ id }: Pick<Room, "id">,
): WorldFixture | null {
	let { lost } = progress.guildmates;
	if (lost === null || lost.end !== null || lost.floor !== floor || lost.room !== id) return null;
	let { who, x, y } = lost;
	return { kind: isWaiting(progress) ? "lost" : "remains", who, x, y };
}

/** Whether somebody waits somewhere on the floor the character is on, alive or not; null for nobody. */
export function trackOn({
	floor,
	progress,
}: Pick<Game, "floor" | "progress">): "fresh" | "old" | null {
	let { lost } = progress.guildmates;
	if (lost === null || lost.end !== null || lost.floor !== floor) return null;
	return isWaiting(progress) ? "fresh" : "old";
}

/** The floors the Guild asks around about, which always have the right one among them. */
export function floorsAsked(floor: number): { from: number; to: number } {
	let from = Math.max(1, floor - (floor % LOST.asked));
	return { from, to: from + LOST.asked - 1 };
}

/** Whether somebody goes down this morning: the character knows enough of them, or enough days went by. */
function isTime({ deepest, guildmates }: Progress, seed: number): boolean {
	if (guildmates.lost !== null || deepest < LOST.from) return false;
	let isKnown = chaptersHeard(guildmates, chosenBy(seed)) >= LOST.chapters;
	return isKnown || guildmates.mornings >= LOST.mornings;
}

/** A place for them on one of the last floors reached, the deepest first by the luck of the seed. */
function placeFor(
	seed: number,
	progress: Progress,
): { floor: number; room: number; x: number; y: number } | null {
	let random = createRandom(seed).derive("lost");
	let { deepest } = progress;
	let floors = Array.from({ length: LOST.above + 1 }, (_, up) => deepest - up);
	for (let floor of random.shuffle(floors)) {
		if (floor < 2 || isCity(floor) || hasBoss(floor) || hasSafeZone(floor)) continue;
		let quiet = furnishFloor(seed, progress, floor).filter(({ world }) => world?.kind === "quiet");
		for (let room of quiet) {
			let spot = findQuietSpot(room, random);
			if (spot !== null) return { floor, room: room.id, ...spot };
		}
	}
	return null;
}

/**
 * Passes a morning: somebody may go down and not come back, never while the character is below nor in the
 * middle of a talk, and whoever waits holds on while the character is on their floor.
 */
export function passLostMorning(game: Game): void {
	let { floor, place, progress, seed, speech } = game;
	let { guildmates } = progress;
	let { lost } = guildmates;
	guildmates.mornings = Math.min(LOST.mornings, guildmates.mornings + 1);
	if (lost !== null) {
		let isNear = place === "floor" && floor === lost.floor;
		if (lost.end === null && isNear && progress.day === lost.until) lost.until++;
		return;
	}
	if (place === "floor" || speech !== null || !isTime(progress, seed)) return;
	let spot = placeFor(seed, progress);
	if (spot === null) return;
	let who = chosenBy(seed);
	if (isHired(progress, who) || isResting(progress, who)) return;
	if (othersBelow(progress).includes(who)) return;
	let { day } = progress;
	guildmates.lost = { who, ...spot, until: day + LOST.days, end: null, ended: 0, told: null };
	game.people = game.people.filter(({ id }) => id !== who);
	game.emit("morning", game.hero, { morning: { kind: "missing", who } });
}

/** Gives them a potion of the belt, which gets them home. Answers false, changing nothing, without one. */
export function giveLostPotion(game: Game): boolean {
	let { progress } = game;
	let { belt, day, guildmates } = progress;
	let { lost } = guildmates;
	if (lost === null || !isWaiting(progress) || belt.potions <= 0) return false;
	belt.potions--;
	let stories = guildmates;
	if (chaptersHeard(guildmates, lost.who) < LOST.chapters) {
		stories = hearChapter(guildmates, lost.who, { chapter: LOST.chapters - 1, day });
	}
	progress.guildmates = { ...stories, lost: { ...lost, end: "saved", ended: day } };
	moveReputation(progress, LOST.reputation);
	thankInn(progress);
	noteHelped(progress, lost.who);
	game.emit("drank", lost);
	return true;
}

/** Brings home what is left of them. */
export function bringHome({ progress }: Game): void {
	let { lost } = progress.guildmates;
	if (lost !== null && lost.end === null) Object.assign(lost, { end: "gone", ended: progress.day });
}

/** What somebody has to say about it that the character has not heard, or null. */
export function wordFrom(progress: Progress, who: GuildmateId): Fate | null {
	let { lost } = progress.guildmates;
	let fate = fateOf(progress);
	if (lost === null || fate === null || absentToday(progress) === who) return null;
	let { told } = lost;
	let isFriend = FRIENDS[lost.who] === who;
	let heard = told?.fate === fate ? told.by.find((one) => one.who === who) : undefined;
	if (heard === undefined) return fate;
	return isFriend && fate === "missing" && heard.day < progress.day ? fate : null;
}

/** Keeps that somebody said it. */
export function hearWord(
	{ day, guildmates: { lost } }: Progress,
	who: GuildmateId,
	fate: Fate,
): void {
	if (lost === null) return;
	let before = lost.told?.fate === fate ? lost.told.by.filter((one) => one.who !== who) : [];
	lost.told = { fate, by: [...before, { who, day }] };
}
