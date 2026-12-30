/**
 * The floors of a playthrough as the character finds them: what the seed and the day put there, with the
 * boss before its stairs, the chests already opened, the passage already found and any bag they lost.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DroppedBag, Progress, Room } from "./types";

import {
	createFloor,
	createFoe,
	endOf,
	PASSAGE_IN,
	WALL_FOOT,
	sizeOf,
	stepOutOfRock,
	TILE,
} from "./floor";
import { isFuriousOn } from "./foes/fury";
import { guardOf, isOfAbyss, partyOf } from "./foes/guards";
import { CAST } from "./foes/parties";
import { placeHorde } from "./hordes/horde";
import { addSanctuary, darkenCircle } from "./lords/sanctuaries";
import { stir } from "./stirring";
import { addLair, darkenLair } from "./tiamat/lair";
import { openDen } from "./world/dens";
import { leaveEnormous } from "./world/enormous";
import { addHall, hangsBelow } from "./world/halls";
import { leaveIdols } from "./world/idols";
import { leaveOddities } from "./world/oddities";

/** What names a room among the ones already searched or opened today. */
export function keyOf(floor: number, room: number): string {
	return `${floor}/${room}`;
}

/**
 * The rooms of a floor with their foes, before anything the character did there. It changes nothing of the
 * playthrough, so a floor may be looked at before anybody walks it. A sanctuary has few walls to open in, so it
 * chooses before a hall that can hang from many.
 */
export function bareFloor(seed: number, { day, world }: Progress, floor: number): Room[] {
	let guard = guardOf(seed, floor, world);
	let cast = { ...CAST, bossPartyOf: () => partyOf(guard) };
	let rooms: Room[] = createFloor(seed, { day, floor, world, cast });
	if (isOfAbyss(guard)) openDen(rooms, { floor, grave: world.grave, guard });
	for (let room of rooms) {
		let boss = room.world?.boss ?? null;
		if (boss === null) continue;
		let isFurious = isFuriousOn(seed, world, floor);
		let strength = { floor, strong: boss.variant, isFurious };
		room.foes.push(createFoe(room.foes.length + 1, guard, boss, strength));
	}
	let isKnown = hangsBelow(world, floor);
	if (isKnown) addHall(seed, { floor, world }, rooms);
	addSanctuary(seed, { floor, world }, rooms);
	if (!isKnown) addHall(seed, { floor, world }, rooms);
	addLair(seed, { floor, world }, rooms);
	leaveIdols(seed, { floor, gods: world.gods }, rooms);
	leaveEnormous(seed, { floor, world }, rooms);
	leaveOddities(seed, { floor, world }, rooms);
	return rooms;
}

/**
 * Moves a bag to where it can be reached: out of a doorway, and into the last room when its own is
 * gone, as happens to a bag saved before the floor's rooms changed.
 */
function settleBag(bag: DroppedBag, rooms: Room[]): void {
	if (rooms[bag.room] === undefined) bag.room = endOf(rooms);
	let { columns, rows } = sizeOf(rooms[bag.room]!);
	bag.x = Math.min((columns - 1.5) * TILE, Math.max(TILE * 1.5, bag.x));
	bag.y = Math.min((rows - 1.5) * TILE, Math.max(TILE * 3.75, bag.y));
	Object.assign(bag, stepOutOfRock(rooms[bag.room]!, bag));
}

/**
 * A floor at the start of a trip. The same playthrough on the same day always finds the same one. A floor is made
 * with its passage beside the stairs, as they were first charted, and it opens here in the wall behind.
 */
export function furnishFloor(seed: number, progress: Progress, floor: number): Room[] {
	let { bags, opened } = progress;
	let rooms = bareFloor(seed, progress, floor);
	stir(seed, progress, { floor, rooms });
	placeHorde(seed, progress, { floor, rooms });
	darkenCircle(progress, { floor, rooms });
	darkenLair(progress, rooms);
	for (let { fixtures, id, world } of rooms) {
		for (let fixture of fixtures) if (fixture.kind === "passage") fixture.y = WALL_FOOT;
		let isSpent = opened.includes(keyOf(floor, id));
		for (let fixture of fixtures) if (fixture.kind === "chest") fixture.isOpen = isSpent;
		for (let fixture of world?.fixtures ?? [])
			if (fixture.kind === "fallen") fixture.used = isSpent;
	}
	if (hasPassage(progress, floor)) openPassage(rooms);
	let map = progress.world.maps.find((one) => one.floor === floor);
	for (let id of map?.rooms ?? []) if (rooms[id] !== undefined) rooms[id].known = true;
	for (let bag of bags) {
		if (bag.floor !== floor) continue;
		settleBag(bag, rooms);
		rooms[bag.room]!.fixtures.push({ kind: "bag", x: bag.x, y: bag.y });
	}
	return rooms;
}

/** Whether the passage of a floor is open: the character came through it, or the cheat opens them all. */
export function hasPassage({ cheats, passages }: Progress, floor: number): boolean {
	return cheats.passages || passages.includes(floor);
}

/** Shows the near end of a floor's passage at its entrance, once. A city, which is one room, has none. */
export function openPassage(rooms: Room[]): void {
	let { fixtures, world } = rooms[0]!;
	if (world?.kind === "city" || fixtures.some(({ kind }) => kind === "passage")) return;
	fixtures.push({ kind: "passage", ...PASSAGE_IN.spot });
}

/** Hides the near end of a floor's passage, as on a floor nobody has crossed. */
export function closePassage(rooms: Room[]): void {
	let [first] = rooms;
	first!.fixtures = first!.fixtures.filter(({ kind }) => kind !== "passage");
}
