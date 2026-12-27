/**
 * The adventurers of the Guild in the places indoors and below: who is in the room the character comes
 * into, and the ground they keep to. They stay away from everything the character uses and from the doors,
 * and in plain sight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { Person, Room, Side, Vector } from "../types";

import { GUILDMATES_AT } from "../balance";
import { isSolid, sizeOf, TILE } from "../floor";
import { standingOn } from "../movement";

import type { GuildmateId } from "./cast";
import type { Place } from "./whereabouts";

import { isGuildmate } from "./cast";
import { calendarOf, whereabouts } from "./whereabouts";

/** How many rows up from its base a stall or a counter hides somebody, and the roof of a house of a city. */
const HIDDEN_BY = { room: 2, city: 5 } as const;

/** How far to each side of a stall its keeper may stand, and how far in front or behind, in pixels. */
const BESIDE_STALL = { x: 56, y: 18 } as const;

/** The middle of the doors of a room of the dungeon. */
function doorsOf(room: Room): Vector[] {
	let { columns, rows } = sizeOf(room);
	let [width, height] = [columns * TILE, rows * TILE];
	let doors: Record<Side, Vector> = {
		up: { x: width / 2, y: 3 * TILE },
		down: { x: width / 2, y: height - TILE },
		left: { x: TILE, y: height / 2 + TILE },
		right: { x: width - TILE, y: height / 2 + TILE },
	};
	return (Object.keys(room.doors) as Side[]).map((side) => doors[side]);
}

/** Whether somebody can stand at a point indoors or below: on free ground, in sight, and out of the way. */
export function isOutOfTheWay(
	{ room, services }: Pick<Game, "room" | "services">,
	{ x, y }: Vector,
): boolean {
	let isIn = (dx: number, dy: number) => isSolid(room, x + dx, y + dy);
	if ([-6, 6].some((side) => isIn(side, 0) || isIn(side, -7))) return false;
	let rows = HIDDEN_BY[room.world?.kind === "city" ? "city" : "room"];
	for (let row = 1; row <= rows; row++) {
		let tiles = room.tiles[Math.floor(y / TILE) + row];
		if ([-8, 8].some((side) => tiles?.[Math.floor((x + side) / TILE)] === "x")) return false;
	}
	let isBesideStall = services.some(
		(one) => Math.abs(one.x - x) < BESIDE_STALL.x && Math.abs(one.y - y) < BESIDE_STALL.y,
	);
	if (isBesideStall) return false;
	let used = [...room.fixtures, ...services, ...doorsOf(room)];
	return used.every((one) => Math.hypot(one.x - x, one.y - y) > GUILDMATES_AT.clear);
}

/** How many ways to arrange a crowded room are tried, the last ones with people closer together. */
const ARRANGEMENTS = [1, 1, 1, 1, 0.75, 0.75, 0.75, 0.6, 0.6, 0.6] as const;

/**
 * Free places of a room for some people, apart from each other; the seed and the day shuffle them. A room
 * where they do not fit at first is arranged again, so everyone who is there today can be seen.
 */
function spotsIn(game: Game, count: number): Vector[] {
	let { columns, rows } = sizeOf(game.room);
	let random = createRandom(game.seed).derive(`spots-${game.floor}-${game.progress.day}`);
	let tiles = Array.from({ length: columns * rows }, (_, index) =>
		standingOn(index % columns, Math.floor(index / columns)),
	).filter((one) => isOutOfTheWay(game, one));
	let best: Vector[] = [];
	for (let closeness of ARRANGEMENTS) {
		let spots: Vector[] = [];
		for (let tile of random.shuffle(tiles)) {
			if (spots.length === count) break;
			let isApart = spots.every(
				(one) => Math.hypot(one.x - tile.x, one.y - tile.y) >= GUILDMATES_AT.apart * closeness,
			);
			if (isApart) spots.push(tile);
		}
		if (spots.length > best.length) best = spots;
		if (best.length >= count) break;
	}
	return best;
}

/** Whether the room the character is in is where somebody spends the day. */
function isHere({ building, current, floor, place, room }: Game, where: Place): boolean {
	if (place === "interior") return where.kind === building;
	if (place !== "floor" || current !== 0 || where.kind !== "below") return false;
	let isQuiet = room.world?.kind === "safe" || room.world?.kind === "city";
	return where.floor === floor && isQuiet;
}

/** Whoever of the Guild spends today in this room of the Guild or of a floor, each in a place of their own. */
export function guildmatesHere(game: Game): Person[] {
	let places = whereabouts(calendarOf(game.seed, game.progress));
	let here: GuildmateId[] = [...places]
		.filter(([, where]) => isHere(game, where))
		.map(([id]) => id);
	return spotsIn(game, here.length).map((spot, index) => ({
		id: here[index]!,
		...spot,
		post: spot,
		facing: "down",
		moving: false,
		walked: 0,
		talking: false,
		goal: null,
		pause: index,
	}));
}

/** The people of the town who are in the streets today. */
export function strollersOn(
	people: ReadonlyArray<Person>,
	game: Pick<Game, "progress" | "seed">,
): Person[] {
	let places: ReadonlyMap<string, Place> = whereabouts(calendarOf(game.seed, game.progress));
	return people.filter(({ id }) => !isGuildmate(id) || places.get(id)?.kind === "street");
}
