/**
 * What the game does ahead of time between frames, one small thing in each: putting together the rooms
 * near the character, and the first ones of the floor below once its stairs are in sight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Room } from "~/app/services/game/types";
import type { Artwork } from "~/resources/art/artwork";

import { arrivalOn, isLair } from "~/app/services/game/floor";
import { bareFloor } from "~/app/services/game/floors";
import { doorOf } from "~/app/services/game/tiamat/lair";

import { isApart } from "./scene";

/** How many rooms away, across and down, one is made ready: a step past what the largest window shows. */
const REACH = { x: 2, y: 2 } as const;

/** How many rooms lie between two, or infinity past the reach. */
function stepsBetween({ at: from }: Room, { at: to }: Room): number {
	let [across, down] = [Math.abs(from.x - to.x), Math.abs(from.y - to.y)];
	return across > REACH.x || down > REACH.y ? Infinity : across + down;
}

/** The rooms in reach of one, itself first and then the closest ones. */
export function roomsAround(rooms: ReadonlyArray<Room>, center: Room): Room[] {
	return rooms
		.filter((room) => stepsBetween(room, center) < Infinity)
		.sort((one, other) => stepsBetween(one, center) - stepsBetween(other, center));
}

/** The things to do ahead of time on one page. */
export class Errands {
	#room: Room | null = null;
	#left: Array<() => void> = [];

	/**
	 * Does the next thing, if any. Meant for the end of every frame: the list is written again when the
	 * character changes rooms, and waits while the view travels between two.
	 */
	run(artwork: Artwork, game: Game): void {
		if (game.place !== "floor" || game.travel !== null) return;
		let { floor, room, rooms } = game;
		if (room !== this.#room) {
			if (room.world === undefined || artwork.stratumOf(room.world, floor) === null) return;
			this.#room = room;
			this.#left = this.#listAround(artwork, game, rooms);
			if (room.fixtures.some(({ kind }) => kind === "stairs-down")) {
				this.#left.push(() => this.#lookBelow(artwork, game, floor + 1));
			}
			return;
		}
		this.#left.shift()?.();
	}

	/** One step for each room around the character. */
	#listAround(artwork: Artwork, game: Game, rooms: ReadonlyArray<Room>): Array<() => void> {
		let ahead = roomsAround(rooms, game.room);
		if (doorOf(game.room) !== undefined) ahead.push(...rooms.filter(isLair));
		return ahead.map((room) => () => void artwork.roomOf(room, game));
	}

	/** Draws up the floor below, and leaves a step for each room around the one its stairs lead to. */
	#lookBelow(artwork: Artwork, { progress, seed }: Game, floor: number): void {
		let rooms = bareFloor(seed, progress, floor);
		let first = rooms[arrivalOn(rooms, "above").room];
		if (first === undefined) return;
		let around = isApart(first) ? [first] : roomsAround(rooms, first);
		this.#left.push(...artwork.foresee(around, floor));
	}
}
