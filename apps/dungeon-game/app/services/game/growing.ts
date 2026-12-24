/**
 * Growth inside the running game: it tells the god's witness what happens in the dungeon, puts the
 * mission on its floor, moves the prey, and answers how much a blow gains from the character's skills.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "./combat";
import type { Game } from "./engine";
import type { Blow } from "./growth/effects";
import type { MissionStage, Track } from "./growth/missions";
import type { GrowthNews, Happening } from "./growth/types";
import type { Foe, Progress, Room } from "./types";

import { FIXED_STEP } from "./balance";
import { isAwake, isBeaten } from "./foes";
import { isBoss } from "./foes/bosses";
import { createFoe } from "./foes/create";
import { speciesOn } from "./foes/parties";
import { isStronger } from "./foes/state";
import { PREY, SURROUNDED } from "./growth/balance";
import { strikeOf } from "./growth/effects";
import { planMission } from "./growth/missions";
import { witness } from "./growth/witness";
import { alert } from "./strikes";
import { stun } from "./weapons/effects";
import { stratumOf } from "./world/strata";

/** How close the character's feet have to pass to the first tracks to find them, in pixels. */
const FINDS = 20;

/** How close a roll passes to a foe to go through it, in pixels. */
const THROUGH = 15;

/** The least a boss has to be stunned for its guard to open, in seconds. */
const OPENS_BOSS = 1;

/** The tracks on each floor of this trip. */
const TRACKS = new WeakMap<Room[], Track[]>();

/** Seconds each prey has been awake. */
const CHASED = new WeakMap<Foe, number>();

/** The tracks of the prey on a floor, empty without a hunt. */
export function tracksOn(rooms: Room[]): ReadonlyArray<Track> {
	return TRACKS.get(rooms) ?? [];
}

/** Tells the growth something that happened, and follows what comes of it. */
export function tell(game: Game, happening: Happening): void {
	let { progress, trip } = game;
	let after = witness({ growth: progress.growth, trip, god: progress.god }, happening);
	progress.growth = after.growth;
	game.trip = after.trip;
	for (let news of after.news) {
		followMission(game, news);
		game.emit("growth", game.hero, { news });
	}
}

/** Tells of a fight left behind, when a foe that knows about the character is still in the room. */
export function tellFlight(game: Game): void {
	let awake = game.room.foes.filter((foe) => isAwake(foe) && !isBeaten(foe));
	if (awake.length === 0) return;
	tell(game, { kind: "fled", isMission: awake.some(({ isMission }) => isMission === true) });
}

/** Changes the floor as the mission goes on: the prey hides somewhere else, or nobody is hunted now. */
function followMission(game: Game, news: GrowthNews): void {
	let { rooms, trip } = game;
	if (news.kind === "prey-moved") {
		removePrey(rooms);
		let stages = stagesOn(game.seed, game.progress, { floor: game.floor, rooms });
		let stage = stages[(trip.attempt?.escapes ?? 0) % Math.max(1, stages.length)];
		if (stage !== undefined) place(rooms, stage, game.floor);
		return;
	}
	if (news.kind !== "mission-lost" && news.kind !== "mission-won") return;
	TRACKS.delete(rooms);
	if (news.kind === "mission-lost" && news.reason === "escaped") removePrey(rooms);
	for (let { foes } of rooms) for (let foe of foes) foe.isMission = false;
}

/** Takes the prey away from wherever it was. */
function removePrey(rooms: ReadonlyArray<Room>): void {
	for (let room of rooms) room.foes = room.foes.filter(({ isMission }) => isMission !== true);
}

/** The places of the mission that waits on a floor; none on any other. */
function stagesOn(
	seed: number,
	{ growth, world }: Progress,
	{ floor, rooms }: { floor: number; rooms: Room[] },
): MissionStage[] {
	let { mission } = growth;
	if (mission.state !== "taken" || mission.floor !== floor) return [];
	let species = speciesOn(stratumOf(seed, floor, world), floor);
	return planMission(mission, { rooms, seed, species })?.stages ?? [];
}

/** Puts the first foes of the mission on its floor, when this is the one. */
export function placeMission(
	seed: number,
	progress: Progress,
	at: { floor: number; rooms: Room[] },
): void {
	let [stage] = stagesOn(seed, progress, at);
	if (stage !== undefined) place(at.rooms, stage, at.floor);
}

/** Puts the foes of a stage in the place of its room's own, with its tracks and its doors open. */
function place(rooms: Room[], { foes, room: id, tracks }: MissionStage, floor: number): void {
	let room = rooms[id]!;
	if (room.world !== undefined) room.world.shut = false;
	room.foes = foes.map((planned, index) => {
		let { isRare: rare, isStrong: strong, life, might, protection, species } = planned;
		let foe = createFoe(index + 1, species, planned, { floor, rare, strong });
		foe.might *= might;
		foe.armor.protection *= protection;
		foe.life *= life;
		foe.isMission = true;
		return foe;
	});
	TRACKS.set(rooms, tracks);
}

/** Runs the hunt for a step: its first tracks are found by walking on them, and the prey tires of being chased. */
export function stepMission(game: Game): void {
	let { mission } = game.progress.growth;
	if (mission.state !== "taken" || mission.floor !== game.floor) return;
	let { current, hero, room, rooms, trip } = game;
	let isFound = tracksOn(rooms).some(
		(track) => track.room === current && Math.hypot(track.x - hero.x, track.y - hero.y) < FINDS,
	);
	if (isFound && trip.attempt === null) tell(game, { kind: "tracked" });
	if (mission.god !== "neith") return;
	let prey = room.foes.find((foe) => foe.isMission === true && isAwake(foe));
	if (prey === undefined) return;
	let time = (CHASED.get(prey) ?? 0) + FIXED_STEP;
	CHASED.set(prey, time);
	if (time >= PREY.patience) tell(game, { kind: "escaped" });
}

/** The foes awake near the character, which count as being surrounded. */
export function nearHero({ hero, room }: Pick<Game, "hero" | "room">): number {
	return room.foes.filter(
		(foe) =>
			isAwake(foe) &&
			!isBeaten(foe) &&
			Math.hypot(foe.x - hero.x, foe.y - hero.y) <= SURROUNDED.reach,
	).length;
}

/** What the skills multiply a blow on a foe by, and whether it is a critical one. */
export function skilledBlow(
	game: Game,
	foe: Foe,
	{ held = 0, isFinisher, with: harm }: Pick<Blow, "with" | "isFinisher"> & Pick<Hit, "held">,
): ReturnType<typeof strikeOf> {
	let { hero, progress } = game;
	let isUnseen = !isAwake(foe);
	return strikeOf(progress.growth, {
		with: harm,
		near: nearHero(game) + (isUnseen ? 1 : 0),
		combo: hero.combo.hits,
		isFinisher,
		isUnseen,
		isStronger: isStronger(foe),
		sinceDodge: hero.evaded,
		held,
	});
}

/** Leaves open every foe the character rolls through, bosses too, with the skill for it. */
export function rollThrough(game: Game): void {
	let { hero, room } = game;
	if (hero.action.kind !== "dodge") return;
	let { voidStep } = game.effects;
	if (voidStep === 0) return;
	for (let foe of room.foes) {
		if (isBeaten(foe) || Math.hypot(foe.x - hero.x, foe.y - hero.y) > THROUGH) continue;
		alert(game, foe);
		stun(foe, isBoss(foe.species) ? Math.max(OPENS_BOSS, voidStep) : voidStep);
	}
}
