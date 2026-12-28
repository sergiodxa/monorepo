/**
 * The notice board of the Guild: who is on it, what hiring and dismissing do, where everybody is meanwhile,
 * and what a playthrough keeps of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Progress } from "../types";

import { goDown, readyProgress } from "../../../test/game";
import { BEFORE_ITEMS, BEFORE_LIBRARY } from "../../../test/old-save";
import { STANDINGS } from "../balance";
import { ADVENTURERS } from "../economy/state";
import { Game, NO_CONTROLS } from "../engine";
import { isSolid } from "../floor";
import { GUILDMATES, isGuildmate } from "../guildmates/cast";
import { awayToday, calendarOf, whereabouts } from "../guildmates/whereabouts";
import { wayTo } from "../movement";
import { readSave } from "../save";

import { BOARD, PAY, TRUST } from "./balance";
import { namesBelow, namesToday, placesOpen } from "./board";
import { COMPANIONS, WAYS } from "./cast";
import { endContracts, keepShare, noteFeat } from "./contract";
import { dismiss, hire, offersToday, priceOf } from "./hiring";
import { noCompany, trustOf } from "./state";

const DAYS = Array.from({ length: 120 }, (_, day) => day + 1);

/** A playthrough of a character with coins who has already been on some floor. */
function progressOn(day: number, deepest = 12, reputation: number = STANDINGS.good): Progress {
	let progress = { ...readyProgress(), day, deepest, reputation, coins: 100_000 };
	progress.jobs.depth = deepest;
	return progress;
}

/** Walks out to the streets and into the Guild. */
function atGuild(progress = progressOn(3)): Game {
	let game = new Game(7, progress);
	Object.assign(game.hero, { x: 160, y: 152 });
	press(game);
	expect(game.place).toBe("town");
	enter(game, "guild");
	expect(game.building).toBe("guild");
	return game;
}

/** Uses whatever is in reach. */
function press(game: Game): void {
	game.step(NO_CONTROLS);
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
}

/** Goes through a door of the town. */
function enter(game: Game, building: "guild"): void {
	game.people = [];
	let door = game.room.fixtures.find((one) => one.building === building)!;
	Object.assign(game.hero, { x: door.x, y: door.y + 11 });
	press(game);
}

/** Leaves the Guild for the streets. */
function leave(game: Game): void {
	let door = game.room.fixtures.find(({ kind }) => kind === "door")!;
	game.people = [];
	Object.assign(game.hero, { x: door.x, y: door.y - 8 });
	press(game);
	expect(game.place).toBe("town");
}

describe("the cast", () => {
	test("has a way of fighting for each adventurer, and somebody for each way", () => {
		expect(Object.keys(COMPANIONS).sort()).toEqual([...GUILDMATES].sort());
		let ways = new Set(Object.values(COMPANIONS).map(({ way }) => way));
		expect(ways).toEqual(new Set(WAYS));
		for (let { helper, way } of Object.values(COMPANIONS)) {
			expect(helper !== undefined).toBe(way === "caller");
		}
	});
});

describe("the board of a city", () => {
	/** A game in the city of a floor, before its board. */
	function atCity(floor: number, progress = progressOn(3, 90)): Game {
		let game = new Game(7, progress);
		game.travelTo(floor);
		expect(game.room.world?.kind).toBe("city");
		let board = game.room.fixtures.find(({ kind }) => kind === "notice-board")!;
		Object.assign(game.hero, { x: board.x, y: board.y + 12, facing: "up" });
		return game;
	}

	test("opens at its foot, with names that are not on the one of the town", () => {
		for (let floor of [15, 45, 90]) {
			let game = atCity(floor);
			press(game);
			expect(game.isAtBoard).toBe(true);
			let names = offersToday(game).map(({ who }) => who);
			expect(names).toEqual(namesBelow(7, game.progress, floor));
			expect(names.length).toBeGreaterThan(0);
			for (let who of names) expect(namesToday(7, game.progress)).not.toContain(who);
		}
	});

	test("has papers for a Guild too small to fill both", () => {
		for (let day of DAYS.slice(0, 40)) {
			let progress = progressOn(day, 40);
			progress.world.gods = 3;
			expect(namesBelow(7, progress, 30).length).toBeGreaterThan(0);
		}
	});

	test("asks for more the further down it is", () => {
		let progress = progressOn(3, 90);
		let who = GUILDMATES[0]!;
		let prices = [0, 15, 30, 45, 60, 90].map((floor) => priceOf(progress, who, floor));
		expect(prices).toEqual([...prices].sort((a, b) => a - b));
		expect(new Set(prices).size).toBe(prices.length);
	});

	test("sends whoever signs with the character right away, once, for what the paper says", () => {
		let game = atCity(30);
		let { price, who } = offersToday(game)[0]!;
		let { coins } = game.progress;
		expect(hire(game, who)).toBeNull();
		expect(game.progress.coins).toBe(coins - price);
		expect(game.allies.map(({ mate }) => mate?.who)).toEqual([who]);
		expect(game.people.map(({ id }) => id)).not.toContain(who);
		expect(offersToday(game).map((one) => one.who)).not.toContain(who);
		expect(hire(game, who)).toBe("away");
		expect(game.allies).toHaveLength(1);
	});

	test("has the notices at the other side of the Guild", () => {
		let game = atCity(15);
		let board = game.room.fixtures.find(({ kind }) => kind === "street-board")!;
		Object.assign(game.hero, { x: board.x, y: board.y + 12, facing: "up" });
		press(game);
		expect(game.isAtNotices).toBe(true);
	});
});

describe("the board", () => {
	test("has three or four names each day, the same ones for a seed, and everyone over time", () => {
		let seen = new Set<string>();
		for (let day of DAYS) {
			let names = namesToday(9, progressOn(day));
			expect(names.length).toBeGreaterThanOrEqual(BOARD.least);
			expect(names.length).toBeLessThanOrEqual(BOARD.most);
			expect(new Set(names).size).toBe(names.length);
			expect(namesToday(9, progressOn(day))).toEqual(names);
			for (let name of names) seen.add(name);
		}
		expect(seen.size).toBe(GUILDMATES.length);
	});

	test("is empty before the first trip, and opens a second place with a good name", () => {
		expect(offersToday(new Game(9, progressOn(1, 0)))).toEqual([]);
		expect(placesOpen(progressOn(1, 0))).toBe(0);
		expect(placesOpen(progressOn(1, 1, STANDINGS.neutral))).toBe(1);
		expect(placesOpen(progressOn(1, 1, STANDINGS.good))).toBe(2);
	});

	test("has only people who are at the Guild, and leaves two of those who bring the news free", () => {
		for (let day of DAYS) {
			let progress = progressOn(day);
			let names = namesToday(9, progress).filter(isGuildmate);
			let places = whereabouts(calendarOf(9, progress));
			for (let name of names) expect(places.get(name)).toEqual({ kind: "guild" });
			expect(ADVENTURERS.filter((id) => names.includes(id)).length).toBeLessThanOrEqual(1);
			expect(awayToday(calendarOf(9, progress)).length).toBeLessThanOrEqual(1);
		}
	});

	test("has everyone on it, and whoever rests, in sight inside the Guild", () => {
		for (let day of DAYS.slice(0, 40)) {
			let progress = progressOn(day);
			let names = namesToday(7, progress);
			let resting = GUILDMATES.filter((id) => !names.includes(id)).slice(0, 2);
			progress.company.resting = resting.map((who) => ({ who, from: day - 1, until: day + 1 }));
			let here = atGuild(progress).people.map(({ id }) => id);
			expect(here).toEqual(expect.arrayContaining([...namesToday(7, progress), ...resting]));
		}
	});

	test("leaves out whoever is lost", () => {
		for (let day of DAYS) {
			let progress = progressOn(day);
			let who = namesToday(9, progress).find((id) => id === "adventurer-7");
			if (who === undefined) continue;
			let lost = { floor: 9, room: 1, x: 1, y: 1, until: day + 3, end: null, ended: 0, told: null };
			progress.guildmates.lost = { who, ...lost };
			expect(namesToday(9, progress)).not.toContain(who);
		}
	});

	test("is reached on foot from the door, and holds the game while it is read", () => {
		let game = atGuild();
		let board = game.room.fixtures.find(({ kind }) => kind === "notice-board")!;
		expect(isSolid(game.room, board.x, board.y)).toBe(false);
		for (let i = 0; i < 600 && game.nearby()?.kind !== "notice-board"; i++) {
			game.step({ ...NO_CONTROLS, move: wayTo(game.room, game.hero, board) });
		}
		expect(game.nearby()?.kind).toBe("notice-board");
		press(game);
		expect(game.isAtBoard).toBe(true);
		expect(game.isPaused).toBe(true);
		game.closeBoard();
		expect(game.isAtBoard).toBe(false);
	});
});

describe("the prompt of the board", () => {
	test("is its own on every day, and beside the keeper it is theirs", () => {
		for (let day of DAYS.slice(0, 40)) {
			let game = atGuild(progressOn(day));
			let board = game.room.fixtures.find(({ kind }) => kind === "notice-board")!;
			Object.assign(game.hero, { x: board.x, y: board.y });
			for (let i = 0; i < 60; i++) game.step(NO_CONTROLS);
			expect(game.nearby()?.kind).toBe("notice-board");
			let counter = game.room.fixtures.find(({ kind }) => kind === "counter")!;
			Object.assign(game.hero, { x: counter.x, y: counter.y });
			game.step(NO_CONTROLS);
			expect(game.nearby()?.kind).toBe("counter");
		}
	});
});

describe("hiring", () => {
	test("takes the advance, empties their place in the Guild and has them wait by the dungeon", () => {
		let game = atGuild();
		let [offer] = offersToday(game);
		expect(game.people.map(({ id }) => id)).toContain(offer!.who);
		let { coins } = game.progress;
		expect(hire(game, offer!.who)).toBeNull();
		expect(game.progress.coins).toBe(coins - offer!.price);
		expect(game.people.map(({ id }) => id)).not.toContain(offer!.who);
		expect(offersToday(game)[0]).toMatchObject({ who: offer!.who, isHired: true });
		leave(game);
		let waiting = game.people.filter(({ id }) => id === offer!.who);
		expect(waiting).toHaveLength(1);
		let way = game.room.fixtures.find(({ kind }) => kind === "dungeon")!;
		expect(Math.hypot(waiting[0]!.x - way.x, waiting[0]!.y - way.y)).toBeLessThan(80);
		let { x, y } = waiting[0]!;
		for (let i = 0; i < 1200; i++) game.step(NO_CONTROLS);
		expect(Math.hypot(waiting[0]!.x - x, waiting[0]!.y - y)).toBeLessThan(3);
	});

	test("leaves everyone else where they were", () => {
		let game = atGuild();
		let before = [...whereabouts(calendarOf(game.seed, game.progress))];
		let { who } = offersToday(game)[0]!;
		hire(game, who);
		let after = [...whereabouts(calendarOf(game.seed, game.progress))];
		expect(after).toEqual(before.filter(([id]) => id !== who));
	});

	test("gives the advance back to whoever changes their mind before the trip", () => {
		let game = atGuild();
		let { coins } = game.progress;
		let people = game.people.map(({ id }) => id).sort();
		let { who } = offersToday(game)[0]!;
		hire(game, who);
		expect(dismiss(game, who)).toBe(true);
		expect(game.progress.coins).toBe(coins);
		expect(game.people.map(({ id }) => id).sort()).toEqual(people);
		expect(dismiss(game, who)).toBe(false);
	});

	test("says what is missing and changes nothing", () => {
		let game = atGuild(progressOn(3, 12, STANDINGS.neutral));
		let [first, second] = offersToday(game);
		game.progress.coins = first!.price - 1;
		expect(hire(game, first!.who)).toBe("coins");
		expect(game.progress.company).toEqual(noCompany());
		game.progress.coins = 100_000;
		expect(hire(game, first!.who)).toBeNull();
		expect(hire(game, second!.who)).toBe("full");
		let missing = GUILDMATES.find((id) => !offersToday(game).some(({ who }) => who === id))!;
		expect(hire(game, missing)).toBe("away");
		expect(game.progress.company.hired).toHaveLength(1);
	});
});

describe("a trip together", () => {
	test("gives them their share of the crystals without losing a fraction", () => {
		let progress = progressOn(3);
		expect(keepShare(progress, 1)).toBe(1);
		progress.company.hired = [{ who: "adventurer-4", paid: 10, day: 3 }];
		let kept = 0;
		for (let i = 0; i < 1000; i++) kept += keepShare(progress, 1);
		expect(kept).toBe(1000 * (1 - PAY.share));
	});

	test("ends as the character comes out, and counts when it was long enough", () => {
		let game = atGuild();
		let { who } = offersToday(game)[0]!;
		hire(game, who);
		leave(game);
		goDown(game);
		expect(dismiss(game, who)).toBe(false);
		game.travelTo(2);
		game.travelTo(3);
		game.takeEvents();
		game.travelTo(0);
		expect(game.takeEvents()).toContainEqual(
			expect.objectContaining({ kind: "companion-left", who, parting: "done" }),
		);
		expect(game.progress.company).toMatchObject({ hired: [], trips: [{ who, count: 1 }] });
	});

	test("counts for nothing when it was short, unless a boss fell in it", () => {
		let game = atGuild();
		let contract = { who: "adventurer-4", paid: 10, day: 3 } as const;
		game.progress.company.hired = [contract];
		endContracts(game, { floors: TRUST.floors - 1, hasFallen: false });
		expect(game.progress.company.trips).toEqual([]);
		game.progress.company.hired = [contract];
		game.floor = 1;
		noteFeat(game);
		endContracts(game, { floors: 1, hasFallen: false });
		expect(game.progress.company).toMatchObject({ hired: [], hasDeed: false });
		expect(game.progress.company.trips).toEqual([{ who: "adventurer-4", count: 1 }]);
	});

	test("makes the advance smaller as their trust grows", () => {
		let game = atGuild();
		let who = "adventurer-4" as const;
		let prices = [priceOf(game.progress, who)];
		game.takeEvents();
		for (let i = 0; i < TRUST.trips.at(-1)!; i++) {
			game.progress.company.hired = [{ who, paid: 1, day: 3 }];
			endContracts(game, { floors: TRUST.floors, hasFallen: false });
			prices.push(priceOf(game.progress, who));
		}
		expect(trustOf(game.progress, who)).toBe(3);
		expect(prices).toEqual([...prices].sort((a, b) => b - a));
		expect(prices.at(-1)).toBeLessThan(prices[0]!);
		let grown = game.takeEvents().filter(({ kind }) => kind === "trust-grew");
		expect(grown.map(({ trust }) => trust)).toEqual([1, 2, 3]);
	});
});

describe("the save", () => {
	test("keeps who is hired, their trust and who rests", async () => {
		let game = atGuild();
		game.progress.company = {
			hired: [{ who: "adventurer-2", paid: 30, day: 3 }],
			trips: [{ who: "adventurer-2", count: 4 }],
			resting: [{ who: "adventurer-9", from: 2, until: 4 }],
			owed: 0.45,
			hasDeed: true,
		};
		let save = { ...(JSON.parse(BEFORE_LIBRARY) as object), progress: game.progress };
		let read = await readSave(JSON.stringify(save));
		expect(isSuccess(read) && read.data.progress.company).toEqual(game.progress.company);
	});

	test.each([BEFORE_ITEMS, BEFORE_LIBRARY])("reads an older one as nobody hired", async (text) => {
		let read = await readSave(text);
		expect(isSuccess(read) && read.data.progress.company).toEqual(noCompany());
	});
});
