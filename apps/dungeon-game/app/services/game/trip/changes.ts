/**
 * Turns the floors of a trip into what they differ in from new ones, and builds them again from it. The
 * same new floor is on both sides of the comparison, so whatever happened on the trip comes back as it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { Game } from "../engine";
import type { Trip } from "../growth/types";
import type { FoeSpecies, Foe, Progress, Room, Vector } from "../types";

import { describeAllies } from "../allies/company";
import { companionsOf, describeCompanions } from "../companions/company";
import { describeEscort } from "../companions/escorts";
import { arrivalOn, sizeOf, stepOffFurniture, TILE } from "../floor";
import { furnishFloor } from "../floors";
import { hasBar, isBoss } from "../foes/bosses";
import { createFoe } from "../foes/create";
import { makeOf } from "../foes/guardian";
import { mindOf } from "../foes/mind";
import { fullLifeOf, hasName } from "../foes/state";
import { placeMission } from "../growing";
import { leftOf, resumeHorde } from "../hordes/horde";
import { shape } from "../kings/melting";
import { placeLife, settleLife } from "../life/placing";
import { isLord } from "../lords/kinds";
import { describeMount } from "../mounts/riding";
import { fits } from "../movement";
import { placeWanted, raiseWanted, requestOfFoe } from "../requests/placing";
import { wakeWith, whoFell } from "../risen";
import { placeRivals, raiseRival } from "../rivals/rivals";
import { isOutbreakHere, leaveQuiet } from "../stirring";
import { placeGolden } from "../styles/slimes/golden";
import { placeMimic } from "../styles/wild/false-chest";
import { isHead } from "../tiamat/kinds";
import { placeVeteran, raiseVeteran } from "../veterans/placing";
import { veteranOn } from "../veterans/veterans";
import { placeWanderer } from "../wandering";
import { isLair, isSanctuary } from "../world/geometry";

import type { RoomChanges, SavedFloor, SavedFoe, SavedTrip } from "./save";

/** A floor walked on a trip, and the day it was first walked. */
export interface WalkedFloor {
	day: number;
	rooms: Room[];
	/** Whether its foes sleep, hunt and keep themselves busy; not on one walked before they did. */
	isLively: boolean;
	/** The kinds that kept away from it. */
	scarce: ReadonlyArray<FoeSpecies>;
}

/** Seconds a crystal has already lain on the floor when its trip goes on, past its fall. */
const LAIN = 1;

/** A floor as the trip would find it if nothing had happened there, with the mission as far as it has gone. */
function newFloor(
	{ memory, progress, seed }: { memory: Trip; progress: Progress; seed: number },
	{ day, floor, isLively, scarce = [] }: Pick<SavedFloor, "day" | "floor" | "isLively" | "scarce">,
): Room[] {
	let rooms = furnishFloor(seed, { ...progress, day }, floor);
	placeMission(seed, progress, { floor, rooms }, memory.attempt?.escapes);
	placeRivals(seed, progress, { floor, rooms });
	placeWanted(seed, progress, { floor, rooms });
	placeWanderer(seed, { ...progress, day }, { floor, rooms });
	placeVeteran(seed, progress, { floor, rooms });
	placeMimic(seed, { ...progress, day }, { floor, rooms });
	placeGolden(seed, { ...progress, day }, { floor, rooms });
	if (isLively === true) placeLife(seed, { ...progress, day }, { floor, rooms, scarce });
	return rooms;
}

/** What tells a foe from the others of its room, on the same floor. */
function nameOf({
	id,
	isMission = false,
	isSpawned = false,
	rare,
	request,
	rival,
	species,
	strong,
	veteran,
}: Foe): string {
	return [id, species, strong, rare, isMission, isSpawned, rival, request, veteran?.id].join(" ");
}

/** A foe as a save keeps it, whole again whatever it has been through. */
function describeFoe(foe: Foe): SavedFoe {
	let {
		id,
		isGiant,
		isMission,
		isSmall,
		isSpawned,
		serves,
		might,
		rare,
		request,
		risen,
		rival,
		species,
		stratum,
		strong,
		traits,
		veteran,
	} = foe;
	let { x, y } = foe;
	return {
		id,
		species,
		x,
		y,
		strong,
		rare,
		might,
		protection: isBoss(species) ? mindOf(foe).protection : foe.armor.protection,
		life: isSmall === true ? mindOf(foe).whole : Math.max(foe.life, fullLifeOf(foe)),
		...(isMission === true ? { isMission } : {}),
		...(isGiant === true ? { isGiant } : {}),
		...(isSmall === true ? { isSmall } : {}),
		...(isSpawned === true ? { isSpawned } : {}),
		...(serves === true ? { serves } : {}),
		...(foe.shield === null ? { isBare: true } : {}),
		...(traits === undefined ? {} : { traits: [...traits] }),
		...(risen === undefined ? {} : { risen: risen.item }),
		...(stratum === undefined ? {} : { stratum }),
		...(rival === undefined ? {} : { rival }),
		...(request === undefined ? {} : { request }),
		...(veteran === undefined ? {} : { isVeteran: true }),
	};
}

/**
 * The foe a save kept. A boss with a life bar comes back as the floor has it, with the life, the armor and
 * the second half it has now, since a save from before the bars counts its life in wounds.
 */
function raiseFoe(
	saved: SavedFoe,
	{ floor, fresh, room }: { floor: number; fresh: ReadonlyArray<Foe>; room: number },
): Foe {
	let { id, isBare, isGiant, isMission, life, might, protection, rare, species, strong } = saved;
	let isFurious = fresh.some((foe) => foe.species === species && mindOf(foe).second === 2);
	let foe = createFoe(id, species, saved, {
		floor,
		rare,
		strong,
		isFurious,
		traits: saved.traits ?? [],
	});
	let { slime } = fresh.find((one) => one.id === id && one.species === species) ?? {};
	if (slime !== undefined) shape(foe, slime.variant, slime.girth);
	if (hasBar(species))
		return Object.assign(foe, { might, ...(isBare === true ? { shield: null } : {}) });
	Object.assign(foe, { life, might });
	foe.armor.protection = protection;
	Object.assign(mindOf(foe), { life, protection, whole: life });
	if (isMission === true) foe.isMission = true;
	if (isGiant === true) foe.isGiant = true;
	if (saved.isSmall === true) foe.isSmall = true;
	if (saved.isSpawned === true) foe.isSpawned = true;
	if (saved.serves === true) foe.serves = true;
	if (isBare === true) foe.shield = null;
	if (saved.stratum !== undefined) makeOf(foe, saved.stratum);
	return saved.risen === undefined ? foe : wakeWith(foe, saved.risen, whoFell(floor, room));
}

/**
 * What happened to the foes of a room: the ones that fell, or all that are left when some came later. The
 * one who guards the Abyss goes back to their post, which the room itself remembers, and a lord to its circle.
 */
function foesOf(room: Room, fresh: Room): Pick<RoomChanges, "gone" | "foes"> {
	let isCourt = room.world?.kind === "court" || isSanctuary(room) || isLair(room);
	let left = room.foes.filter(
		({ isHorde, serves, species }) =>
			isHorde !== true &&
			!(isCourt && serves === true) &&
			!isLord(species) &&
			!isHead(species) &&
			species !== "forerunner",
	);
	let names = new Set(left.map(nameOf));
	let known = new Set(fresh.foes.map(nameOf));
	if (left.some((foe) => !known.has(nameOf(foe)))) return { foes: left.map(describeFoe) };
	let gone = fresh.foes.filter((foe) => !names.has(nameOf(foe))).map(({ id }) => id);
	return gone.length > 0 ? { gone } : {};
}

/** Whether a room has something of a kind, and whether it was already used; null without one. */
function stateOf(room: Room, kind: "chest" | "fallen"): boolean | null {
	if (kind === "chest") {
		let chest = room.fixtures.find((fixture) => fixture.kind === kind);
		return chest === undefined ? null : chest.isOpen === true;
	}
	let fallen = room.world?.fixtures.find((fixture) => fixture.kind === kind);
	return fallen === undefined ? null : fallen.used === true;
}

/** How many are left of the horde of a room, once it has begun; 0 once it fell. */
function hordeOf(room: Room, fresh: Room): Pick<RoomChanges, "horde"> {
	if (room.horde === undefined) return fresh.horde === undefined ? {} : { horde: 0 };
	return room.horde.hasBegun ? { horde: leftOf(room) } : {};
}

/** What a room differs in from the same one of a new floor, or null when it is just like it. */
function describeRoom(room: Room, fresh: Room): RoomChanges | null {
	let crystals = room.crystals.map(({ size, x, y }) => ({ size, x, y }));
	let loot = room.fixtures.flatMap(({ isLeft, item, kind, x, y }) =>
		kind === "loot" && item !== undefined
			? [{ x, y, item, ...(isLeft === true ? { isLeft } : {}) }]
			: [],
	);
	let [isOpen, isSearched] = [stateOf(room, "chest"), stateOf(room, "fallen")];
	let changes: Omit<RoomChanges, "id"> = {
		...foesOf(room, fresh),
		...(room.visited ? { isVisited: true } : {}),
		...hordeOf(room, fresh),
		...(crystals.length > 0 ? { crystals } : {}),
		...(loot.length > 0 ? { loot } : {}),
		...(room.fixtures.some(({ kind }) => kind === "embers") ? { isBurnt: true } : {}),
		...(isOpen !== null && isOpen !== stateOf(fresh, "chest") ? { isOpen } : {}),
		...(isSearched !== null && isSearched !== stateOf(fresh, "fallen") ? { isSearched } : {}),
		...((room.world?.detail?.spent.length ?? 0) > 0
			? { spent: [...room.world!.detail!.spent] }
			: {}),
	};
	return Object.keys(changes).length === 0 ? null : { id: room.id, ...changes };
}

/**
 * The foes a save kept, with each rival, each veteran and each one somebody asked about as strong as the playthrough
 * says; one it does not know is gone.
 */
function raiseAll(
	seed: number,
	saved: ReadonlyArray<SavedFoe>,
	progress: Progress,
	at: { floor: number; fresh: ReadonlyArray<Foe>; room: number },
): Foe[] {
	return saved.flatMap((foe) => {
		if (foe.request !== undefined) {
			let request = requestOfFoe(progress, { request: foe.request });
			return request === null ? [] : [raiseWanted(seed, request, foe.id, foe)];
		}
		if (foe.isVeteran === true) {
			let veteran = veteranOn(seed, progress, at.floor);
			return veteran === null ? [] : [raiseVeteran(veteran, foe.id, foe)];
		}
		if (foe.rival === undefined) return [raiseFoe(foe, at)];
		let rival = progress.rivals.waiting.find(({ id }) => id === foe.rival);
		return rival === undefined ? [] : [raiseRival(rival, foe.id, foe)];
	});
}

/** Leaves a room of a new floor as the trip did. */
function change(
	room: Room,
	changes: RoomChanges,
	{ floor, progress, seed }: { floor: number; progress: Progress; seed: number },
): void {
	let {
		crystals = [],
		foes,
		gone = [],
		horde,
		isBurnt,
		isOpen,
		isSearched,
		isVisited,
		loot = [],
		spent = [],
	} = changes;
	let detail = room.world?.detail ?? null;
	if (detail !== null) detail.spent = [...spent];
	let settled = (foes ?? []).map((foe) => ({ ...foe, ...stepOffFurniture(room, foe) }));
	if (foes !== undefined)
		room.foes = raiseAll(seed, settled, progress, { floor, fresh: room.foes, room: room.id });
	if (room.world !== undefined && room.foes.some(hasName)) room.world.shut = false;
	room.foes = room.foes.filter(({ id }) => !gone.includes(id));
	if (horde !== undefined) resumeHorde(room, horde);
	room.visited = isVisited === true;
	room.crystals = crystals.map((crystal) => ({
		...crystal,
		...stepOffFurniture(room, crystal),
		time: LAIN,
	}));
	for (let fixture of room.fixtures) {
		if (fixture.kind === "campfire" && isBurnt === true) fixture.kind = "embers";
		if (fixture.kind === "chest") fixture.isOpen = isOpen ?? fixture.isOpen === true;
	}
	for (let fixture of room.world?.fixtures ?? []) {
		if (fixture.kind === "fallen") fixture.used = isSearched ?? fixture.used === true;
	}
	for (let { isLeft, item, x, y } of loot) {
		let at = stepOffFurniture(room, { x, y });
		room.fixtures.push({ kind: "loot", ...at, item, ...(isLeft === true ? { isLeft } : {}) });
	}
}

/** Whether a point is inside a room, over whatever ground. */
function isInside(room: Room, { x, y }: Vector): boolean {
	let { columns, rows } = sizeOf(room);
	return x >= 0 && y >= 0 && x <= columns * TILE && y <= rows * TILE;
}

/** Whether what a save says of a room can be true. */
function isPossible(room: Room | undefined, { crystals, foes, loot }: RoomChanges): boolean {
	if (room === undefined) return false;
	return [crystals, foes, loot].every((all) => all?.every((at) => isInside(room, at)) ?? true);
}

/** The trip in progress as a save keeps it, with every floor it walked. */
export function describeTrip(
	game: Game,
	walked: ReadonlyMap<number, WalkedFloor>,
	elapsed: number,
): SavedTrip {
	let { carried, current, floor, hero, progress, seed, shards, trip: memory } = game;
	let { burning, facing, poisoned, slowed, stamina, tireless = 0, venom, wounds } = hero;
	let mount = describeMount(hero);
	let at: Vector & { room: number } = { room: current, x: hero.x, y: hero.y };
	let floors = [...walked].map(([number, { day, isLively, rooms, scarce }]): SavedFloor => {
		let fresh = newFloor(
			{ memory, progress, seed },
			{ day, floor: number, isLively, scarce: [...scarce] },
		);
		if (number === floor && !fits(fresh[current]!, hero)) at = arrivalOn(fresh, "above");
		let isQuiet = isOutbreakHere(fresh) && !isOutbreakHere(rooms);
		let changed = rooms.flatMap((room, id) => describeRoom(room, fresh[id]!) ?? []);
		return {
			floor: number,
			day,
			...(isQuiet ? { isQuiet } : {}),
			...(isLively ? { isLively } : {}),
			...(scarce.length > 0 ? { scarce: [...scarce] } : {}),
			rooms: changed,
		};
	});
	return {
		floor,
		...at,
		facing,
		wounds,
		stamina,
		mana: game.magic.mana,
		burning,
		slowed,
		poisoned,
		venom,
		...(tireless > 0 ? { tireless } : {}),
		...(mount === null ? {} : { mount }),
		carried,
		shards,
		elapsed,
		memory,
		floors,
		...(game.lastBeaten === null ? {} : { lastBeaten: game.lastBeaten }),
		...(game.lucky.length > 0 ? { lucky: [...game.lucky] } : {}),
		...(game.allies.some(({ mate }) => mate === null) ? { allies: describeAllies(game) } : {}),
		...(companionsOf(game).length > 0 ? { companions: describeCompanions(game) } : {}),
		...describeEscort(game),
	};
}

/** Builds the floors of a trip, or null as soon as one of them cannot be as the save says. */
function build(
	seed: number,
	progress: Progress,
	{ floor: here, floors, memory, room, ...hero }: SavedTrip,
): Map<number, WalkedFloor> | null {
	let walked = new Map<number, WalkedFloor>();
	for (let saved of floors) {
		let { day, floor } = saved;
		if (floor < 1 || floor > progress.deepest || day > progress.day) return null;
		let rooms = newFloor({ memory, progress, seed }, saved);
		if (saved.isQuiet === true) leaveQuiet(rooms);
		for (let changes of saved.rooms) {
			if (!isPossible(rooms[changes.id], changes)) return null;
			change(rooms[changes.id]!, changes, { floor, progress, seed });
		}
		for (let one of rooms) settleLife(one);
		walked.set(floor, {
			day,
			rooms,
			isLively: saved.isLively === true,
			scarce: saved.scarce ?? [],
		});
	}
	let around = walked.get(here)?.rooms[room];
	if (
		around === undefined ||
		!isInside(around, hero) ||
		!fits(around, stepOffFurniture(around, hero))
	)
		return null;
	return walked;
}

/**
 * The floors of a saved trip as it left them, or null when the character could never be there: a floor
 * nobody has reached, a room it does not have, or a place inside a wall.
 */
export function rebuildFloors(
	seed: number,
	progress: Progress,
	trip: SavedTrip,
): Map<number, WalkedFloor> | null {
	let built = wrap(() => build(seed, progress, trip));
	return isFailure(built) ? null : built.data;
}
