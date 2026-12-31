/**
 * What the character can reach from where they stand: something to use, somebody to talk to, or a way
 * out their feet are on. Nothing is within reach while a foe is awake or the character is busy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { Fixture, Person, Room, Vector } from "./types";
import type { WorldFixture } from "./world/types";

import { PEOPLE } from "./balance";
import { hasRoomForLoot } from "./finds";
import { BESIDE, isLair, TILE } from "./floor";
import { isAwake, isBeaten } from "./foes";
import { isBoss } from "./foes/bosses";
import { isLoot, isSmall } from "./pack";

/** Anything the button can use. */
export type Usable = Fixture | WorldFixture;

/** What only the world of the dungeon has, which tells its things apart from the fixtures of any room. */
const SERVICES: ReadonlySet<Usable["kind"]> = new Set<WorldFixture["kind"]>([
	"merchant",
	"repairer",
	"banker",
	"clerk",
	"carrier",
	"shelter",
	"inn",
	"fallen",
	"shrine",
	"grave",
	"carving",
	"note",
	"teller",
	"barricade",
	"abyss-door",
	"guardian",
	"lost",
	"remains",
	"awaited",
	"trace",
	"hurt",
	"keepsake",
	"animal",
	"grazer",
	"feast",
	"circle",
	"lair-door",
]);

/** Whether something to use is of the world and not a fixture of the room. */
export function isService(one: Usable): one is WorldFixture {
	return SERVICES.has(one.kind);
}

/** How close the character has to be to use something, or to take small loot by walking over it. */
export const REACH = { fixture: 28, crystal: 14 } as const;

/** Half the size of what the character's feet have to touch to take each way out on foot. */
const WAYS = {
	exit: { x: 18, y: 3 },
	door: { x: 11, y: 9 },
	dungeon: { x: 15, y: 9 },
	floor: { x: 11, y: 10 },
} as const;

/** Whether a boss still stands in a room, asleep or fighting. */
export function hasGuard({ foes }: Room): boolean {
	return foes.some((foe) => isBoss(foe.species) && !isBeaten(foe));
}

/** Whether there is nothing to do with a fixture: a fire gone out, an open chest, a body on its feet, or loot to walk over. */
function isIdle(game: Game, one: Usable): boolean {
	switch (one.kind) {
		case "embers":
			return true;
		case "loot":
			return !isLoot(one) || isSmall(one);
		case "circle":
		case "feast":
			return one.used === true;
		case "chest":
			return one.isOpen === true;
		case "fallen":
			return one.used === true || game.room.foes.some(({ risen }) => risen !== undefined);
		case "lair-door":
			return one.used === true || hasGuard(game.room);
		case "stairs-down":
			return hasGuard(game.room);
		default:
			return false;
	}
}

/**
 * How far something counts as being. What the bag has no room for comes after everything else, so it never
 * keeps the button from what is beside it.
 */
function rankOf(game: Game, one: Usable, distance: number): number {
	return one.kind === "loot" && !hasRoomForLoot(game, one) ? distance + REACH.fixture : distance;
}

/** The closest fixture within reach, whoever is around. */
function closestFixture(game: Game): Usable | null {
	let { hero, room, services } = game;
	if (hero.action.kind !== "free" || room.foes.some(isAwake)) return null;
	let found: Usable | null = null;
	let closest = Infinity;
	for (let fixtures of [room.fixtures, services]) {
		for (let fixture of fixtures) {
			let distance = Math.hypot(fixture.x - hero.x, fixture.y - hero.y);
			if (distance >= REACH.fixture || isIdle(game, fixture)) continue;
			let rank = rankOf(game, fixture, distance);
			if (rank < closest) [found, closest] = [fixture, rank];
		}
	}
	return found;
}

/**
 * Who the character could talk to right now: the closest person, when no fixture is closer. Whoever looks at
 * the board in the street is reading it, however close somebody walks past.
 */
export function listenerNear(game: Game): Person | null {
	let { hero, people, speech } = game;
	if (speech !== null || people.length === 0 || hero.action.kind !== "free") return null;
	if (game.place === "floor" && game.room.foes.some(isAwake)) return null;
	let fixture = closestFixture(game);
	if (fixture?.kind === "street-board" && hero.facing === "up") return null;
	let found: Person | null = null;
	let closest: number = Math.min(
		PEOPLE.reach,
		fixture === null ? Infinity : Math.hypot(fixture.x - hero.x, fixture.y - hero.y),
	);
	for (let person of people) {
		let distance = Math.hypot(person.x - hero.x, person.y - hero.y);
		if (distance < closest) [found, closest] = [person, distance];
	}
	return found;
}

/** What the character could use right now, with nobody speaking and no one closer to talk to. */
export function fixtureNear(game: Game): Usable | null {
	if (game.speech !== null || listenerNear(game) !== null) return null;
	return closestFixture(game);
}

/**
 * Whether the character walks to the side of the room a passage is on, in front of its mouth and no further from
 * the wall than where people come out. It makes a floor one straight walk from each of its stairs to the other.
 */
function isPassingBy({ hero, room }: Game, mouth: Vector, move: Vector): boolean {
	let outwards = Math.sign(mouth.x - (room.tiles[0]!.length * TILE) / 2);
	let isInFront = hero.y >= mouth.y && hero.y <= BESIDE.left.y + 1;
	return isInFront && move.x * outwards > Math.abs(move.y);
}

/** Whether the character walks against an open door, or has their feet on stairs or a passage. */
export function isOnWay(game: Game, { building, kind, x, y }: Fixture, move: Vector): boolean {
	let across = Math.abs(game.hero.x - x);
	let along = Math.abs(game.hero.y - y);
	if (kind === "stairs-down" || kind === "stairs-up" || kind === "passage") {
		if (across > WAYS.floor.x) return false;
		return along <= WAYS.floor.y || (kind === "passage" && isPassingBy(game, { x, y }, move));
	}
	if (kind === "lair-stairs") {
		let into = isLair(game.room) ? move.y : -move.y;
		return into > Math.abs(move.x) && across <= WAYS.floor.x && along <= WAYS.floor.y;
	}
	if (kind !== "door" && kind !== "dungeon") return false;
	let isInside = game.place !== "town";
	if (!isInside && building !== undefined && !game.opens(building)) return false;
	let towards = isInside ? move.y : -move.y;
	let { x: width, y: depth } = isInside ? WAYS.exit : WAYS[kind];
	return towards > Math.abs(move.x) && across <= width && along <= depth;
}
