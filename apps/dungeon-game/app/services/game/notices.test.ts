/**
 * The board in the street: it is read on foot beside the door of the Guild and never gets mixed up with it
 * or with whoever is around, it tells what happens today and nothing more, and it remembers what was read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { goDown, growthAt, readyProgress } from "../../test/game";

import type { Stirring } from "./economy/state";
import type { Request } from "./requests/state";
import type { Fixture, Person, Progress } from "./types";

import { newsFrom } from "./economy/adventurers";
import { Game, NO_CONTROLS } from "./engine";
import { isSolid } from "./floor";
import { calendarOf, whereabouts } from "./guildmates/whereabouts";
import { DEFAULT_LOOK } from "./look";
import { wayTo } from "./movement";
import { hasNews, noNotices, noticesToday } from "./notices";
import { readSave, SAVE_VERSION } from "./save";

/** Something that stirs. */
function stirring(kind: Stirring["kind"], floor: number, change: Partial<Stirring> = {}): Stirring {
	return {
		id: `${kind}-${floor}`,
		kind,
		floor,
		species: kind === "wanderer" ? "lantern-moth" : "spider",
		since: 7,
		isKnown: false,
		isPosted: false,
		...change,
	};
}

/** Something a person asks for. */
function asked(from: Request["from"], floor = 2): Request {
	return {
		id: `request-${from}`,
		from,
		tale: 1,
		floor,
		goal: { kind: "find", thing: "cane" },
		pay: 40,
	};
}

/** A game in the streets with this happening and nobody around. */
function inTown(
	stirrings: Stirring[] = [],
	requests: Request[] = [],
	change: Partial<Progress> = {},
): Game {
	let game = new Game(7, {
		...readyProgress(),
		day: 6,
		deepest: 5,
		growth: growthAt(3),
		...change,
	});
	game.travelTo(0);
	game.progress.economy.stirrings = stirrings;
	game.progress.requests.asked = requests;
	game.people = [];
	game.travel = null;
	return game;
}

/** The board of the streets. */
function boardOf({ room }: Game): Fixture {
	return room.fixtures.find(({ kind }) => kind === "street-board")!;
}

/** Walks up to the board and looks at it. */
function walkUp(game: Game): void {
	let { x, y } = boardOf(game);
	for (let i = 0; i < 2400 && game.nearby()?.kind !== "street-board"; i++) {
		game.step({ ...NO_CONTROLS, move: wayTo(game.room, game.hero, { x, y: y + 8 }) });
	}
	game.step({ ...NO_CONTROLS, move: { x: 0, y: -1 } });
}

/** Presses the button once. */
function press(game: Game): void {
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
}

/** Somebody who stands at a point. */
function standing(x: number, y: number): Person {
	let still = { facing: "down", moving: false, walked: 0, talking: false, goal: null } as const;
	return { id: "neighbor-6", x, y, post: { x, y }, ...still, pause: 99 };
}

describe("the board", () => {
	test("is read on foot, and holds the game still until it is closed", () => {
		let game = inTown([stirring("wanderer", 4)]);
		walkUp(game);
		expect(game.nearby()?.kind).toBe("street-board");
		press(game);
		expect(game).toMatchObject({ isAtNotices: true, isPaused: true });
		let { x, y } = game.hero;
		for (let i = 0; i < 30; i++) game.step({ ...NO_CONTROLS, move: { x: 1, y: 0 } });
		expect(game.hero).toMatchObject({ x, y });
		game.closeNotices();
		expect(game.isPaused).toBe(false);
	});

	test("never shares its place with the door of the Guild", () => {
		let game = inTown();
		let board = boardOf(game);
		let door = game.room.fixtures.find(({ building }) => building === "guild")!;
		let at = (one: Fixture) => {
			Object.assign(game.hero, { x: one.x, y: one.y + 8, facing: "up" });
			return game.nearby();
		};
		expect(isSolid(game.room, board.x, board.y + 8)).toBe(false);
		expect(at(board)).toBe(board);
		expect(at(door)).toBe(door);
	});

	test("is what the button uses for whoever looks at it, however close somebody walks by", () => {
		let game = inTown();
		walkUp(game);
		let { x, y } = game.hero;
		for (let aside of [-12, -6, 6, 12]) {
			game.people = [standing(x + aside, y + 2)];
			expect(game.listener()).toBeNull();
			expect(game.nearby()?.kind).toBe("street-board");
		}
		game.hero.facing = "right";
		game.people = [standing(x + 6, y)];
		expect(game.listener()?.id).toBe("neighbor-6");
	});

	test("nobody of the town stops where it is read", () => {
		let game = new Game(3, { ...readyProgress(), deepest: 5, day: 2 });
		game.travelTo(0);
		let board = boardOf(game);
		Object.assign(game.hero, { x: board.x - 300, y: board.y + 200 });
		let still = new Map<Person, number>();
		for (let i = 0; i < 60 * 240; i++) {
			game.step(NO_CONTROLS);
			for (let one of game.people) {
				let isThere = Math.hypot(one.x - board.x, one.y - board.y) < 28 && !one.moving;
				still.set(one, isThere ? (still.get(one) ?? 0) + 1 : 0);
				expect(still.get(one)).toBeLessThan(60);
			}
		}
	});
});

describe("what it says", () => {
	test("the wanderer first, then what stirs on the floors reached, then who asks for help", () => {
		let { progress, seed } = inTown(
			[
				stirring("rare", 3),
				stirring("outbreak", 6),
				stirring("outbreak", 2),
				stirring("wanderer", 4),
			],
			[asked("neighbor-2", 6)],
		);
		expect(noticesToday(seed, progress).map(({ floor, kind }) => [kind, floor])).toEqual([
			["wanderer", 4],
			["outbreak", 2],
			["rare", 3],
			["request", 6],
		]);
	});

	test("leaves out a request once it is accepted, and all of them for whoever has not registered", () => {
		let game = inTown([], [asked("neighbor-2")]);
		let { progress, seed } = game;
		Object.assign(game.hero, { x: 444, y: 215, facing: "right" });
		game.people = [{ ...standing(460, 215), id: "neighbor-2" }];
		progress.registered = false;
		expect(noticesToday(seed, progress)).toEqual([]);
		progress.registered = true;
		expect(noticesToday(seed, progress)).toHaveLength(1);
		for (let i = 0; i < 8 && game.encounter === null; i++) press(game);
		expect(game.encounter).toMatchObject({ kind: "request", isTaken: false });
		game.answerEncounter("accept");
		expect(noticesToday(seed, progress)).toEqual([]);
	});

	test("tells who is inside the Guild, and leaves out whoever is below", () => {
		let met = new Set<string>();
		for (let day = 1; day <= 40; day++) {
			let game = inTown([], [asked("adventurer-4")], { day });
			let { progress, seed } = game;
			let place = whereabouts(calendarOf(seed, progress)).get("adventurer-4")?.kind;
			met.add(place ?? "away");
			let notices = noticesToday(seed, progress).filter(({ kind }) => kind !== "feast");
			if (place === "below") expect(notices).toEqual([]);
			else expect(notices).toMatchObject([{ isAtGuild: place === "guild" }]);
		}
		expect([...met]).toEqual(expect.arrayContaining(["street", "guild", "below"]));
	});

	test("follows the days of a playthrough: the wanderer the day before and on its day", () => {
		let game = inTown([], [], { day: 5 });
		let days: Record<number, boolean> = {};
		while (game.progress.day < 8) {
			game.progress.time = 5.99;
			let { day } = game.progress;
			for (let i = 0; i < 600 && game.progress.day === day; i++) game.step(NO_CONTROLS);
			let notices = noticesToday(game.seed, game.progress);
			days[game.progress.day] = notices.some(({ kind }) => kind === "wanderer");
		}
		expect(days).toEqual({ 6: true, 7: true, 8: false });
	});
});

describe("what is new", () => {
	test("is over once it is read, which also marks what stirs as known", () => {
		let game = inTown([stirring("wanderer", 4), stirring("rare", 3)], [asked("neighbor-2")]);
		let { progress, seed } = game;
		expect(hasNews(seed, progress)).toBe(true);
		walkUp(game);
		press(game);
		expect(hasNews(seed, progress)).toBe(false);
		expect(progress.economy.stirrings.map(({ isKnown }) => isKnown)).toEqual([true, true]);
		expect(newsFrom(progress.economy, "adventurer-1")[0]).toMatchObject({ isKnown: true });
		expect(game.takeEvents().map(({ kind }) => kind)).toContain("street-board");

		progress.economy.stirrings.push(stirring("outbreak", 2));
		expect(hasNews(seed, progress)).toBe(true);
	});

	test("is nothing on a day with nothing, and the board still opens", () => {
		let game = inTown();
		expect(hasNews(game.seed, game.progress)).toBe(false);
		walkUp(game);
		press(game);
		expect(game.isAtNotices).toBe(true);
	});

	test("is not looked for below", () => {
		let game = inTown();
		goDown(game);
		expect(game.nearby()?.kind).not.toBe("street-board");
	});
});

describe("the save", () => {
	/** Reads a playthrough back. */
	async function reopen(progress: object): Promise<Progress> {
		let save = { version: SAVE_VERSION, seed: 7, look: DEFAULT_LOOK, progress };
		let read = await readSave(JSON.stringify(save));
		if (read.status === "failure") throw read.error;
		return read.data.progress;
	}

	test("keeps what was read, and one from before the board has read nothing", async () => {
		let game = inTown([stirring("wanderer", 4)]);
		walkUp(game);
		press(game);
		expect((await reopen(game.progress)).notices).toEqual({ read: ["wanderer-4"] });

		let { notices: _notices, ...older } = game.progress;
		let old = await reopen(older);
		expect(old.notices).toEqual(noNotices());
		expect(hasNews(7, old)).toBe(true);
	});
});
