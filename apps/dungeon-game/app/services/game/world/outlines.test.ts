/**
 * The outlines and sizes of rooms: every one can be drawn and walked, each style has its own taste, whole floors
 * can be crossed, and a playthrough that began while rooms were rectangles keeps the ones it knew.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { readyProgress } from "~/app/test/game";
import { BEFORE_STYLES } from "~/app/test/old-save";
import { problemsOn, roomsOn } from "~/app/test/walks";

import type { Side } from "../types";

import { Game, NO_CONTROLS } from "../engine";
import { furnishFloor } from "../floors";
import { readSave } from "../save";

import type { StyleId } from "./types";

import { doorAt, isHall, isSolid, sizeOf, spanOf } from "./geometry";
import { newWorld, oldWorld, settleWorld } from "./memory";
import { isPlain } from "./outlines";
import { cut, isSound, pickShape, PREFERRED, SHAPE_IDS } from "./shapes";
import { isShaped } from "./strata";

/** The inside of a room of one screen. */
const ONE_SCREEN = { width: 18, height: 8 } as const;

/** One floor out of every five, from the first to the last ones that differ, each of another playthrough. */
const WALKED = Array.from({ length: 24 }, (_, index) => ({
	floor: index * 5 + 1 + (index % 4),
	seed: index + 1,
}));

/** An outline of one screen with solid rock around it. */
function wall(inside: ReadonlyArray<string>): string[] {
	let rock = "#".repeat(ONE_SCREEN.width + 2);
	return [rock, rock, rock, ...inside.map((row) => `#${row}#`), rock];
}

describe("the outlines", () => {
	test.each(SHAPE_IDS)("%s comes out whole most times, and takes rock out of the room", (shape) => {
		let random = createRandom(7).derive(shape);
		let rooms = Array.from({ length: 40 }, () => wall(cut(shape, ONE_SCREEN, random)));
		let sound = rooms.filter(isSound);

		expect(sound.length).toBeGreaterThan(8);
		expect(sound.every((tiles) => tiles.slice(3, 11).join("").includes("#", 1))).toBe(true);
	});

	test("a room with a way one tile wide, or in two pieces, is not one", () => {
		let half = "#".repeat(6);
		let split = Array.from({ length: 8 }, () => `........##........`);
		let narrow = split.map((row, index) => (index === 4 ? ".".repeat(18) : row));

		expect(isSound(wall(split))).toBe(false);
		expect(isSound(wall(narrow))).toBe(false);
		expect(isSound(wall(Array.from({ length: 8 }, () => `${half}......${half}`)))).toBe(true);
	});

	test("each style prefers its own outlines, and every outline is somebody's", () => {
		let styles = Object.keys(PREFERRED) as StyleId[];
		for (let style of styles) {
			let random = createRandom(3).derive(style);
			let picked = Array.from({ length: 300 }, () => pickShape(style, random)).filter(
				(one) => one !== null,
			);
			let own = picked.filter((shape) => PREFERRED[style].includes(shape));

			expect(own.length / picked.length).toBeGreaterThan(0.5);
		}
		expect(new Set(styles.flatMap((style) => PREFERRED[style]))).toEqual(new Set(SHAPE_IDS));
	});
});

describe("the floors of a new playthrough", () => {
	test("each can be walked from its entrance to its stairs, its chests and everybody in it", () => {
		expect(WALKED.flatMap(({ floor, seed }) => problemsOn(seed, floor))).toEqual([]);
	}, 60_000);

	test("they have rooms of one screen and of several, plain and cut", () => {
		let rooms = WALKED.flatMap(({ floor, seed }) => roomsOn(seed, floor)).filter(
			(room) => !isHall(room),
		);
		let spans = new Set(rooms.map((room) => `${spanOf(room).across}x${spanOf(room).down}`));

		expect(spans).toEqual(new Set(["1x1", "2x1", "1x2", "2x2"]));
		expect(rooms.some(isPlain)).toBe(true);
		expect(rooms.filter((room) => !isPlain(room)).length).toBeGreaterThan(rooms.length / 2);
	}, 60_000);

	test("no two rooms of a floor take the same place of the map", () => {
		for (let { floor, seed } of WALKED) {
			let places = roomsOn(seed, floor).flatMap((room) => {
				let { across, down } = spanOf(room);
				return Array.from(
					{ length: across * down },
					(_, index) => `${room.at.x + (index % across)} ${room.at.y + Math.floor(index / across)}`,
				);
			});

			expect(new Set(places).size).toBe(places.length);
		}
	}, 60_000);
});

describe("the doors of rooms of any outline", () => {
	test.each([2, 17, 33, 47])(
		"on floor %i each leads to free ground of the room past it",
		(floor) => {
			let start = new Game(5, { ...readyProgress(), deepest: floor });
			start.travelTo(floor);
			let ways = start.rooms.flatMap(({ doors, id }) =>
				(Object.entries(doors) as [Side, number][]).map(([side, next]) => ({ id, next, side })),
			);

			for (let { id, next, side } of ways) {
				start.travelTo(0);
				start.travelTo(floor);
				for (let room of start.rooms) room.foes = [];
				let { x, y } = doorAt(start.rooms[id]!, side);
				let inside = { up: [0, 20], down: [0, -10], left: [14, 4], right: [-14, 4] }[side];
				start.current = id;
				let move = {
					up: { x: 0, y: -1 },
					down: { x: 0, y: 1 },
					left: { x: -1, y: 0 },
					right: { x: 1, y: 0 },
				}[side];
				Object.assign(start.hero, { x: x + inside[0]!, y: y + inside[1]! });
				for (let step = 0; step < 90 && start.current === id; step++) {
					start.step({ ...NO_CONTROLS, move });
				}
				while (start.travel !== null) start.step(NO_CONTROLS);

				expect(start.current, `${side} from ${id}`).toBe(next);
				expect(isSolid(start.room, start.hero.x, start.hero.y)).toBe(false);
			}
		},
		60_000,
	);
});

describe("a playthrough that had begun", () => {
	test("it keeps the rooms of every floor it knew, and the ones deeper have outlines", () => {
		let world = settleWorld(oldWorld(), 12);

		expect(world.squared).toBe(12);
		expect([isShaped(world, 12), isShaped(world, 13)]).toEqual([false, true]);
	});

	test("going deeper later changes no floor it has been given", () => {
		let world = settleWorld(settleWorld(oldWorld(), 12), 40);

		expect(world.squared).toBe(12);
	});

	test("a floor with something promised on it stays too", () => {
		expect(settleWorld(oldWorld(), 12, [15]).squared).toBe(15);
	});

	test("a new one has outlines from its first floor", () => {
		expect(isShaped(newWorld({ seed: 1, run: "new" }), 1)).toBe(true);
	});

	test("a published save opens on the same floor, with its rooms as they were", async () => {
		let save = unwrap(await readSave(BEFORE_STYLES));
		let { deepest, world } = save.progress;
		let settled = settleWorld(world, deepest);
		let progress = { ...save.progress, world: settled };
		let known = furnishFloor(save.seed, progress, 8);
		let deeper = [9, 11, 12, 13].flatMap((floor) => furnishFloor(save.seed, progress, floor));

		expect(settled.squared).toBe(8);
		expect(known.filter((room) => !isHall(room)).every(isPlain)).toBe(true);
		expect(known.filter((room) => !isHall(room)).every((room) => sizeOf(room).columns === 20)).toBe(
			true,
		);
		expect(deeper.every(isPlain)).toBe(false);
	});
});
