/**
 * What comes of finding another adventurer below: what they left is read, and whoever is hurt goes home with the
 * character, by whichever way they take, for what the Guild would have charged. When something goes wrong on the way
 * the Guild carries them home, so nobody is ever lost for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Escorted } from "../../allies/state";
import type { Game } from "../../engine";
import type { PersonId, Progress, Room } from "../../types";
import type { WorldFixture } from "../../world/types";
import type { GuildmateId } from "../cast";

import { growTrust, sendToRest } from "../../companions/contract";
import { escortedOf, joinEscort } from "../../companions/escorts";
import { tripsWith } from "../../companions/state";
import { speak } from "../../companions/voice";
import { rescueFee } from "../../economy/travel";
import { thankInn } from "../../inn";
import { noteHelped } from "../../neighborhood/feast";
import { moveReputation } from "../../reputation";
import { DEPTHS } from "../../world/balance";
import { isGuildmate } from "../cast";
import { chaptersHeard } from "../stories";

import type { Remembered, Sighting } from "./state";

import { EARNS, TALKS } from "./balance";
import { sightingOn, walkingHome } from "./state";

/** What the others have in a room for the character to use: what somebody left, or somebody hurt. */
export function othersIn(
	{ floor, place, progress }: Pick<Game, "floor" | "place" | "progress">,
	{ id }: Pick<Room, "id">,
): WorldFixture[] {
	if (place !== "floor") return [];
	let sighting = sightingOn(progress, floor);
	if (sighting === null || sighting.room !== id || sighting.stage === "walking") return [];
	let { kind, trace, who, x, y } = sighting;
	if (kind === "fight") return [];
	return [{ kind, other: who, x, y, ...(trace === undefined ? {} : { trace }) }];
}

/** What tells of somebody further in on the floor the character is on, or null: a fight that is heard, or a call. */
export function heardOn({
	floor,
	progress,
}: Pick<Game, "floor" | "progress">): "fight" | "hurt" | null {
	let sighting = sightingOn(progress, floor);
	if (sighting === null || sighting.stage === "walking" || sighting.kind === "trace") return null;
	return sighting.kind;
}

/** Whether the character knows somebody well enough to tell what is theirs. */
export function isKnown(progress: Progress, who: GuildmateId): boolean {
	let { guildmates } = progress;
	let isFriend = chaptersHeard(guildmates, who) > 0 || tripsWith(progress, who) > 0;
	return isFriend || guildmates.others.met.includes(who);
}

/** Keeps that the character met somebody, who has something to say about it the next time they talk. */
export function remember({ guildmates }: Progress, who: GuildmateId, about: Remembered): void {
	let { others } = guildmates;
	if (!others.met.includes(who)) others.met.push(who);
	let before = others.owed.filter((one) => one.who !== who);
	others.owed = [...before, { who, about }].slice(-TALKS);
}

/** What somebody has yet to say about how they met below, or null. */
export function rememberedBy({ guildmates }: Progress, who: PersonId): Remembered | null {
	return guildmates.others.owed.find((one) => one.who === who)?.about ?? null;
}

/** Keeps that they said it. */
export function hearRemembered({ guildmates }: Progress, who: PersonId): void {
	let { others } = guildmates;
	others.owed = others.owed.filter((one) => one.who !== who);
}

/**
 * Looks at what somebody left. A note is always signed, and the rest only tells something to whoever knows them. It
 * stays where it is, and its owner hears about a note once.
 */
export function readTrace(game: Game): void {
	let { floor, progress } = game;
	let sighting = sightingOn(progress, floor);
	if (sighting?.kind !== "trace" || sighting.trace === undefined) return;
	let { stage, trace, who } = sighting;
	game.encounter = {
		kind: "trace",
		who,
		trace,
		isKnown: trace === "note" || isKnown(progress, who),
	};
	if (stage === "waiting" && trace === "note") remember(progress, who, "note");
	sighting.stage = "seen";
}

/** Listens to somebody hurt, who asks to be taken home. */
export function findHurt(game: Game): void {
	let { floor, progress } = game;
	let sighting = sightingOn(progress, floor);
	if (sighting?.kind !== "hurt") return;
	sighting.stage = "seen";
	game.encounter = {
		kind: "hurt",
		who: sighting.who,
		pay: rescueFee(floor),
		canCome: escortedOf(game) === null,
	};
}

/** Has somebody hurt get up and walk beside the character from now on. */
export function takeAlong(game: Game): void {
	let { floor, progress } = game;
	let sighting = sightingOn(progress, floor);
	if (sighting?.kind !== "hurt" || escortedOf(game) !== null) return;
	let { who, x, y } = sighting;
	sighting.stage = "walking";
	joinEscort(game, who, { x, y });
	speak(game, who, "rescued");
}

/**
 * The coins the Guild pays for somebody, by the floor they were found on. Whoever goes on down to the next place that
 * sells the trip home is paid as from there, so the fare always leaves something.
 */
export function payFor({ floor: found }: Pick<Sighting, "floor">, from: number): number {
	return rescueFee(Math.max(found, Math.min(from, found + DEPTHS.safeEvery)));
}

/** Ends a meeting, and has whoever was hurt rest at the Guild for some days. */
function close(progress: Progress, sighting: Sighting): void {
	sighting.stage = "over";
	if (sighting.kind === "hurt") sendToRest(progress, sighting.who);
}

/**
 * Ends what goes on below as the character leaves the dungeon from a floor. Whoever walked with them is home, and the
 * Guild pays for it; after a fall it brings both, and nobody pays. A fight left behind ends without them.
 */
export function comeBack(game: Game, from: number, hasFallen: boolean): void {
	let { hero, progress } = game;
	let { others } = progress.guildmates;
	for (let one of others.sightings) if (one.kind === "fight") one.stage = "over";
	let sighting = walkingHome(progress);
	if (sighting === null) return;
	let { who } = sighting;
	close(progress, sighting);
	if (game.voices.now?.who === who) game.voices.now = null;
	if (hasFallen) {
		game.emit("other-carried", hero, { who, parting: "fell" });
		return;
	}
	let coins = payFor(sighting, from);
	progress.coins += coins;
	others.saved++;
	thankInn(progress);
	noteHelped(progress, who);
	moveReputation(progress, EARNS.home);
	remember(progress, who, "home");
	growTrust(game, who);
	game.encounter = { kind: "home", who, pay: coins };
	game.emit("other-home", hero, { who, coins });
}

/** Has the Guild carry home whoever walked with the character and cannot go on. */
export function loseHurt({ progress }: Game, { mate }: Escorted): void {
	let sighting = walkingHome(progress);
	if (sighting?.who === mate.who) close(progress, sighting);
}

/** Closes the walk of a trip that was never saved or cannot go on: the Guild already brought them. */
export function endWalk(progress: Progress): void {
	let sighting = walkingHome(progress);
	if (sighting !== null) close(progress, sighting);
}

/**
 * Passes a morning: whoever was met on another day has gone home on their own, except on the floor the character is
 * on. Somebody hurt whom they left for later was found by the Guild, which is told.
 */
export function passOthersMorning(game: Game): void {
	let { floor, hero, place, progress } = game;
	let { others } = progress.guildmates;
	let isStaying = (one: Sighting) =>
		one.stage === "walking" ||
		one.day >= progress.day ||
		(place === "floor" && one.floor === floor && one.stage !== "over");
	let gone = others.sightings.filter((one) => !isStaying(one));
	others.sightings = others.sightings.filter(isStaying);
	for (let one of gone) {
		if (one.kind !== "hurt" || one.stage !== "seen") continue;
		close(progress, one);
		game.emit("other-carried", hero, { who: one.who });
	}
}

/** Whether somebody walking beside the character is an adventurer on the way home. */
export function isRescued({ mate }: Escorted): boolean {
	return isGuildmate(mate.who);
}
