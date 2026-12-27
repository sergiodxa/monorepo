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
import type { MissionFoe, MissionStage, Track } from "./growth/missions";
import type { GrowthNews, Happening } from "./growth/types";
import type { Foe, Progress, Room, Vector } from "./types";
import type { RoomWorld } from "./world/types";

import { FIXED_STEP, NOTICE_TIME } from "./balance";
import { directionTo, facingOf } from "./combat";
import { noteFeat } from "./companions/contract";
import { isAwake, isBeaten } from "./foes";
import { isBoss } from "./foes/bosses";
import { createFoe } from "./foes/create";
import { speciesOn } from "./foes/parties";
import { fullLifeOf, isStronger } from "./foes/state";
import { FIELD, PREY, SURROUNDED, THEFT } from "./growth/balance";
import { strikeOf } from "./growth/effects";
import { isCrossing, planMission, spotsAwayFrom } from "./growth/missions";
import { witness } from "./growth/witness";
import { alert } from "./strikes";
import { stun } from "./weapons/effects";
import { stratumOf } from "./world/strata";

/** How close the character's feet have to pass to the first tracks to find them, in pixels. */
const FINDS = 20;

/** How close the character has to come to take the prize, and to the stairs to have crossed a floor, in pixels. */
const TAKES = 13;
const ARRIVES = 26;

/** How close a roll passes to a foe to go through it, in pixels. */
const THROUGH = 15;

/** The least a boss has to be stunned for its guard to open, in seconds. */
const OPENS_BOSS = 1;

/** The tracks on each floor of this trip. */
const TRACKS = new WeakMap<Room[], Track[]>();

/** Something to steal, and its room. */
export interface Prize extends Vector {
	room: number;
}

/** What has to be stolen on each floor of this trip. */
const PRIZES = new WeakMap<Room[], Prize>();

/** Seconds each prey has been awake. */
const CHASED = new WeakMap<Foe, number>();

/** The tracks of the prey on a floor, empty without a hunt. */
export function tracksOn(rooms: Room[]): ReadonlyArray<Track> {
	return TRACKS.get(rooms) ?? [];
}

/** What Hermes wants stolen on a floor, or null when it is not there, or not any more. */
export function prizeOn(rooms: Room[]): Prize | null {
	return PRIZES.get(rooms) ?? null;
}

/** Tells the growth something that happened, and follows what comes of it. */
export function tell(game: Game, happening: Happening): void {
	let { progress, trip } = game;
	let after = witness(
		{
			growth: progress.growth,
			trip,
			god: progress.god,
			known: progress.magic.slots.filter((slot) => slot !== null).length,
		},
		happening,
	);
	progress.growth = after.growth;
	game.trip = after.trip;
	let isBoss = happening.kind === "felled" && happening.isBoss;
	if (isBoss || after.news.some(({ kind }) => kind === "mission-won")) noteFeat(game);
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
	if (news.kind === "mission-began" && news.god === "pachamama") {
		bringWave(game, FIELD.waves.length - 1);
		return;
	}
	if (news.kind === "wave-fell") {
		bringWave(game, news.left);
		return;
	}
	if (news.kind !== "mission-lost" && news.kind !== "mission-won") return;
	TRACKS.delete(rooms);
	PRIZES.delete(rooms);
	FIELDS.delete(rooms);
	if (["hermes", "illapa", "ogun"].includes(news.god)) settleFoes(rooms);
	if (news.kind === "mission-lost" && news.reason === "escaped") removePrey(rooms);
	for (let { foes } of rooms) for (let foe of foes) foe.isMission = false;
}

/** Seconds a new wave takes to come at the character, with its sign over it. */
const COMES_IN = 1.1;

/** Brings the next wave of a siege or of the ground to defend into the room, away from the character and awake. */
function bringWave(game: Game, left: number): void {
	let stages = stagesOn(game.seed, game.progress, { floor: game.floor, rooms: game.rooms });
	let wave = stages.length - 1 - left;
	let stage = stages[wave];
	if (stage === undefined) return;
	let { hero, room } = game;
	let spots = spotsAwayFrom(room, hero, stage.foes.length);
	let foes = stage.foes.map((planned, index) => {
		let foe = raise({ ...planned, ...spots[index] }, wave * WAVE_IDS + index + 1, game.floor);
		foe.action = { kind: "rest", time: 0, length: COMES_IN };
		foe.facing = facingOf(directionTo(foe, hero));
		foe.noticed = NOTICE_TIME;
		return foe;
	});
	room.foes = [...room.foes, ...foes];
}

/** What sets the ids of each wave apart from those of the ones before. */
const WAVE_IDS = 10;

/** Gives back their whole life to the ones left of a group that did not fall at once, which are common foes now. */
function settleFoes(rooms: ReadonlyArray<Room>): void {
	for (let { foes } of rooms) {
		for (let foe of foes)
			if (foe.isMission === true) foe.life = Math.max(foe.life, fullLifeOf(foe));
	}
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

/** The rooms of a floor its mission may use, by their ids; none on any other floor. */
export function missionRooms(
	seed: number,
	progress: Progress,
	at: { floor: number; rooms: Room[] },
): number[] {
	return stagesOn(seed, progress, at).map(({ room }) => room);
}

/** Puts the foes of the mission on its floor, when this is the one: the first, or the prey after some escapes. */
export function placeMission(
	seed: number,
	progress: Progress,
	at: { floor: number; rooms: Room[] },
	escapes = 0,
): void {
	let stages = stagesOn(seed, progress, at);
	let stage = stages[escapes % Math.max(1, stages.length)];
	if (stage !== undefined) place(at.rooms, stage, at.floor);
	let { mission } = progress.growth;
	if (mission.state !== "taken" || !isCrossing(mission.god) || mission.floor !== at.floor) return;
	for (let { world } of at.rooms) if (world !== undefined) world.shut = false;
}

/** A foe of the mission as it was planned. */
function raise(planned: MissionFoe, id: number, floor: number): Foe {
	let { isRare: rare, isStrong: strong, life, might, protection, species } = planned;
	let foe = createFoe(id, species, planned, { floor, rare, strong });
	foe.might *= might;
	foe.armor.protection *= protection;
	foe.life *= life;
	foe.isMission = true;
	if (planned.isGiant === true) foe.isGiant = true;
	if (planned.isBare === true) foe.shield = null;
	return foe;
}

/** Puts the foes of a stage in the place of its room's own, with its tracks, its doors open and none of its style's detail. */
function place(
	rooms: Room[],
	{ field, foes, prize, room: id, tracks }: MissionStage,
	floor: number,
): void {
	let room = rooms[id]!;
	if (room.world !== undefined) Object.assign(room.world, { shut: false, detail: null });
	room.foes = foes.map((planned, index) => raise(planned, index + 1, floor));
	TRACKS.set(rooms, tracks);
	if (field !== undefined) {
		FIELDS.set(rooms, { room: id, outside: 0, ...field });
		if (room.world !== undefined) disarm(room.world);
	}
	if (prize === undefined) return;
	PRIZES.set(rooms, { room: id, ...prize });
	if (room.world !== undefined) disarm(room.world);
	for (let foe of room.foes) foe.facing = lookOf(foe);
}

/** Takes the arrows and the spikes out of a room, which would wake its guards or stand where the character has to. */
function disarm(world: RoomWorld): void {
	world.slits = [];
	world.ground = world.ground.map((row) => row.replaceAll("^", "."));
}

/** Which way each guard of the prize looks, one after another, starting each at a different one. */
export const ROUNDS = ["down", "left", "up", "right"] as const;

/** Which way a guard looks by how long it has stood there. */
function lookOf({ action, id }: Foe): Foe["facing"] {
	return ROUNDS[(Math.floor(action.time / THEFT.turns) + id) % ROUNDS.length]!;
}

/** Turns the guards of the prize, all of them at the same time, so there is always a way behind them. */
function turnGuards({ room }: Game): void {
	for (let foe of room.foes) {
		if (foe.isMission === true && foe.action.kind === "idle") foe.facing = lookOf(foe);
	}
}

/** Whether a foe guards something to be stolen, which sees only what is right ahead of it. */
export function isSentry({ progress }: Pick<Game, "progress">, foe: Foe): boolean {
	let { mission } = progress.growth;
	return foe.isMission === true && mission.state === "taken" && mission.god === "hermes";
}

/** Runs the theft: it begins at the room of the prize, and it is done once the character touches it. */
function stepTheft(game: Game): void {
	let prize = prizeOn(game.rooms);
	if (prize === null || prize.room !== game.current) return;
	if (game.trip.attempt === null) tell(game, { kind: "ventured" });
	turnGuards(game);
	let { hero } = game;
	if (Math.hypot(prize.x - hero.x, prize.y - hero.y) > TAKES) return;
	game.emit("stolen", prize);
	tell(game, { kind: "achieved" });
}

/** The ground Pachamama wants defended on a floor, and how long the character has been out of it. */
export interface Field extends Vector {
	room: number;
	/** Seconds out of it, which stay at zero until the defense begins. */
	outside: number;
}

/** The ground to defend on each floor that has one. */
const FIELDS = new WeakMap<Room[], Field>();

/** The ground to defend on a floor, or null when there is none, or not any more. */
export function fieldOn(rooms: Room[]): Field | null {
	return FIELDS.get(rooms) ?? null;
}

/** Runs the defense: it begins once the character steps on the ground, and being out of it for long loses it. */
function stepField(game: Game): void {
	let field = fieldOn(game.rooms);
	if (field === null) return;
	let { current, hero } = game;
	let isHere = field.room === current;
	let isInside = isHere && Math.hypot(field.x - hero.x, field.y - hero.y) <= FIELD.radius;
	if (game.trip.attempt === null) {
		if (isInside) tell(game, { kind: "ventured" });
		return;
	}
	field.outside = isInside ? 0 : field.outside + FIXED_STEP;
	if (field.outside >= FIELD.outside) tell(game, { kind: "strayed" });
}

/** The room the character was in a step before, on each floor somebody has to cross. */
const CROSSED = new WeakMap<Room[], number>();

/** The foes already left behind on each floor where Loki counts them. */
const SLIPPED = new WeakMap<Room[], Set<Foe>>();

/** Counts the foes awake in the room the character has just gone out of, each of them once. */
function countSlipped({ progress, rooms, trip }: Game): number {
	if (progress.god !== "loki" || trip.attempt === null) return 0;
	let room = rooms[CROSSED.get(rooms) ?? 0]!;
	let known = SLIPPED.get(rooms) ?? new Set();
	SLIPPED.set(rooms, known);
	let left = room.foes.filter((foe) => isAwake(foe) && !isBeaten(foe) && !known.has(foe));
	for (let foe of left) known.add(foe);
	return left.length;
}

/** Forgets the crossing of a floor, for whoever goes from one of its stairs to the other by the passage. */
export function skipCrossing(game: Game): void {
	CROSSED.set(game.rooms, game.current);
	let { mission } = game.progress.growth;
	if (mission.state !== "taken" || !isCrossing(mission.god)) return;
	if (game.trip.attempt !== null) game.trip = { ...game.trip, attempt: null };
}

/** Runs the crossing: it begins through a door of the first room, and it is done at the stairs down. */
function stepCrossing(game: Game): void {
	let { current, hero, room, rooms, trip } = game;
	let before = CROSSED.get(rooms) ?? current;
	if (before === 0 && current !== 0 && trip.attempt === null) {
		SLIPPED.delete(rooms);
		tell(game, { kind: "ventured" });
	}
	let foes = before === current || (trip.attempt?.left ?? 1) === 0 ? 0 : countSlipped(game);
	CROSSED.set(rooms, current);
	if (foes > 0) tell(game, { kind: "slipped", foes });
	if (game.trip.attempt === null) return;
	let isThere = room.fixtures.some(
		({ kind, x, y }) => kind === "stairs-down" && Math.hypot(x - hero.x, y - hero.y) < ARRIVES,
	);
	if (isThere) tell(game, { kind: "achieved" });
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
	if (mission.god === "hermes") stepTheft(game);
	if (isCrossing(mission.god)) stepCrossing(game);
	if (mission.god === "pachamama") stepField(game);
	if (mission.god !== "neith") return;
	let prey = room.foes.find((foe) => foe.isMission === true && isAwake(foe));
	if (prey === undefined) return;
	let time = (CHASED.get(prey) ?? 0) + FIXED_STEP;
	CHASED.set(prey, time);
	if (time >= PREY.patience) tell(game, { kind: "escaped" });
}

/** The foes awake near the character, which count as being surrounded. */
export function nearHero({ hero, room }: Pick<Game, "hero" | "room">): number {
	let near = 0;
	for (let foe of room.foes) {
		if (!isAwake(foe) || isBeaten(foe)) continue;
		if (Math.hypot(foe.x - hero.x, foe.y - hero.y) <= SURROUNDED.reach) near++;
	}
	return near;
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
