/**
 * Checks what is made ready ahead of time: the closest rooms first and one a frame, nothing while the view
 * travels, and rooms of the floor below that come out as the character finds them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test, vi } from "vitest";

import type { Room } from "~/app/services/game/types";
import type { Artwork } from "~/resources/art/artwork";

import { Game } from "~/app/services/game/engine";
import { endOf } from "~/app/services/game/floor";
import { bareFloor } from "~/app/services/game/floors";
import { newWorld } from "~/app/services/game/world/memory";
import { readyProgress } from "~/app/test/game";
import { sketchOf } from "~/resources/art/strata/pictures";

import { Errands, roomsAround } from "./errands";

/** A game on a floor of a playthrough. */
function gameOn(floor: number, seed = 3): Game {
	let world = newWorld({ seed, run: "this-one", hardcore: false });
	let game = new Game(seed, { ...readyProgress({ world }), god: "tyr", deepest: 140 });
	game.travelTo(floor);
	return game;
}

/** An artwork that only notes which rooms it was asked for. */
function notebook() {
	let asked: Room[] = [];
	let foreseen: Room[] = [];
	let artwork = {
		stratumOf: vi.fn(() => ({})),
		roomOf: (room: Room) => void asked.push(room),
		foresee: (rooms: Room[]) => rooms.map((room) => () => void foreseen.push(room)),
	} as unknown as Artwork;
	return { artwork, asked, foreseen };
}

/** How the rooms of a floor look, one text for each. */
function looksOf(rooms: ReadonlyArray<Room>, floor: number): string[] {
	return rooms.map(({ id, tiles, world }) => sketchOf(floor, { id, tiles, world: world! }));
}

describe("the rooms around the character", () => {
	test("are made ready one a frame, from the closest one", () => {
		let game = gameOn(12);
		let { artwork, asked } = notebook();
		let errands = new Errands();
		let near = roomsAround(game.rooms, game.room);
		errands.run(artwork, game);
		expect(asked).toEqual([]);
		for (let [index] of near.entries()) {
			errands.run(artwork, game);
			expect(asked).toHaveLength(index + 1);
		}
		expect(asked).toEqual(near);
		expect(asked[0]).toBe(game.room);
		errands.run(artwork, game);
		expect(asked).toHaveLength(near.length);
	});

	test("wait while the view travels to another, and for the stratum to be painted", () => {
		let game = gameOn(12);
		let { artwork, asked } = notebook();
		let errands = new Errands();
		errands.run(artwork, game);
		game.travel = { from: 0, side: "left", time: 0 };
		errands.run(artwork, game);
		expect(asked).toEqual([]);
		game.travel = null;
		vi.mocked(artwork.stratumOf).mockReturnValue(null);
		let unpainted = new Errands();
		for (let frame = 0; frame < 5; frame++) unpainted.run(artwork, game);
		expect(asked).toEqual([]);
	});
});

describe("the floor below", () => {
	test("is made ready in the room of the stairs, without changing the playthrough", () => {
		let game = gameOn(12);
		game.current = endOf(game.rooms);
		let { artwork, foreseen } = notebook();
		let errands = new Errands();
		let before = JSON.stringify(game.progress);
		for (let frame = 0; frame < 30; frame++) errands.run(artwork, game);
		expect(foreseen.length).toBeGreaterThan(0);
		expect(foreseen[0]!.id).toBe(0);
		expect(JSON.stringify(game.progress)).toBe(before);
	});

	test.each([3, 7, 2026])("comes out as the character finds it in playthrough %i", (seed) => {
		let same = 0;
		let all = 0;
		for (let floor = 1; floor <= 120; floor += 7) {
			let game = gameOn(floor, seed);
			let found = looksOf(game.rooms, floor);
			let foreseen = looksOf(bareFloor(seed, game.progress, floor), floor);
			all += found.length;
			same += found.filter((look, index) => look === foreseen[index]).length;
		}
		expect(all).toBeGreaterThan(80);
		expect(same / all).toBeGreaterThan(0.95);
	});
});
