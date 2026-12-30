/**
 * Where the other adventurers are met: whether a floor has somebody today, which one and in which room. It is
 * decided once, when the floor is walked for the first time in a day, by a stream of chance of its own, and never
 * where a mission, an outbreak, a wanderer, a king or somebody lost already gives the floor its story.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Progress, Room } from "../../types";
import type { GuildmateId } from "../cast";

import { postedToday } from "../../companions/board";
import { outbreakOn, rareOn } from "../../economy/outbreaks";
import { takenOn } from "../../economy/taken";
import { wandererOn } from "../../economy/weekly";
import { hasName } from "../../foes/state";
import { isWanderer } from "../../foes/wanderers";
import { missionRooms } from "../../growing";
import { isKing } from "../../kings/kinds";
import { escortBelow } from "../../requests/escorts";
import { withoutHall } from "../../world/halls";
import { hasBoss, hasSafeZone, isCity, isThreshold } from "../../world/strata";
import { guildOf } from "../cast";
import { absentToday } from "../lost";
import { findQuietSpot } from "../quiet";

import type { Meeting, Sighting } from "./state";

import { CHANCES, FIGHT, FROM, RESTS } from "./balance";
import { standsOut } from "./fighting";
import { TRACES, walkingHome } from "./state";

/** The rooms where somebody can be in the middle of a fight. */
const FIGHTS: ReadonlySet<string | undefined> = new Set(["combat", "hazard", "nest"]);

/** A floor as it was just made. */
interface Made {
	floor: number;
	rooms: Room[];
}

/** Whether a floor has a story of its own today, which nobody comes across. */
function isBusy(seed: number, progress: Progress, { floor, rooms }: Made): boolean {
	let { economy, guildmates } = progress;
	if (isCity(floor) || hasBoss(floor) || hasSafeZone(floor) || isThreshold(floor)) return true;
	if (missionRooms(seed, progress, { floor, rooms }).length > 0) return true;
	if (outbreakOn(economy, floor) !== null || rareOn(economy, floor) !== null) return true;
	if (takenOn(economy, floor) !== null || wandererOn(progress, floor) !== null) return true;
	if (guildmates.lost?.end === null && guildmates.lost.floor === floor) return true;
	return rooms.some(
		({ foes, world }) => world?.kind === "court" || foes.some(({ species }) => isKing(species)),
	);
}

/** Whether a kind of meeting can come now: the character has been deep enough, and the last one is some days old. */
function isTime(progress: Progress, kind: Meeting, floor: number): boolean {
	let { day, deepest, guildmates } = progress;
	let from = FROM[kind];
	if (Math.max(deepest, floor) < from.deepest || floor < from.floor) return false;
	if (day - guildmates.others.last[kind] < RESTS[kind]) return false;
	if (kind === "trace") return true;
	return walkingHome(progress) === null && escortBelow(progress) === null;
}

/** The meeting a floor would have by its luck, or null for most. */
function rollFor(random: SeededRandom): Meeting | null {
	let roll = random.next();
	for (let kind of ["hurt", "fight", "trace"] as const) {
		if (roll < CHANCES[kind]) return kind;
		roll -= CHANCES[kind];
	}
	return null;
}

/** Whoever can be met below today: nobody hired, on the board, at rest, lost or already met today. */
export function freeToday(seed: number, progress: Progress): GuildmateId[] {
	let { away, guild } = postedToday(seed, progress);
	let absent = absentToday(progress);
	let met = progress.guildmates.others.sightings.map(({ who }) => who);
	return guildOf(progress.world.gods).filter(
		(id) => id !== absent && ![...away, ...guild, ...met].includes(id),
	);
}

/** The rooms a meeting can be in, the ones that suit it best first. */
function roomsFor(
	random: SeededRandom,
	progress: Progress,
	kind: Meeting,
	{ floor, rooms }: Made,
): Room[] {
	let taken = progress.requests.taken.flatMap((one) =>
		one.floor === floor ? (one.spot?.room ?? []) : [],
	);
	let free = withoutHall(rooms).filter(
		({ foes, id }) =>
			id !== 0 &&
			!taken.includes(id) &&
			!foes.some((foe) => hasName(foe) || isWanderer(foe.species)),
	);
	let quiet = random.shuffle(
		free.filter(({ foes, world }) => world?.kind === "quiet" && foes.length === 0),
	);
	if (kind === "hurt") return quiet;
	let fights = random.shuffle(
		free.filter(({ fixtures, foes, world }) => {
			let isCommon =
				foes.length >= FIGHT.least && foes.length <= FIGHT.most && !foes.some(standsOut);
			let isAside = fixtures.every((one) => one.kind !== "stairs-down");
			return FIGHTS.has(world?.kind) && isCommon && isAside && world?.shut !== true;
		}),
	);
	return kind === "fight" ? fights : [...quiet, ...fights];
}

/** Puts a kind of meeting on a floor, or answers null when it has no room for it or nobody is free. */
export function plan(seed: number, progress: Progress, kind: Meeting, made: Made): Sighting | null {
	let { day } = progress;
	let { floor } = made;
	let random = createRandom(seed).derive(`others-${floor}-${day}-${kind}`);
	let people = freeToday(seed, progress);
	if (people.length === 0) return null;
	let who = random.pick(people);
	let trace = random.pick(TRACES);
	for (let room of roomsFor(random, progress, kind, made)) {
		let spot = findQuietSpot(room, random);
		if (spot === null) continue;
		return {
			kind,
			who,
			...(kind === "trace" ? { trace } : {}),
			floor,
			day,
			room: room.id,
			...spot,
			stage: "waiting",
		};
	}
	return null;
}

/**
 * Decides whom a new floor has, keeping what it already had today. Whoever was met on it another day is long gone.
 */
export function placeOthers(seed: number, progress: Progress, made: Made): void {
	let { day, guildmates } = progress;
	let { others } = guildmates;
	let { floor } = made;
	if (
		others.sightings.some(
			(one) => one.floor === floor && (one.day === day || one.stage === "walking"),
		)
	)
		return;
	others.sightings = others.sightings.filter((one) => one.floor !== floor);
	let random = createRandom(seed).derive(`others-${floor}-${day}`);
	let kind = rollFor(random);
	if (kind === null || !isTime(progress, kind, floor) || isBusy(seed, progress, made)) return;
	let sighting = plan(seed, progress, kind, made);
	if (sighting === null) return;
	others.sightings.push(sighting);
	others.last[kind] = day;
}
