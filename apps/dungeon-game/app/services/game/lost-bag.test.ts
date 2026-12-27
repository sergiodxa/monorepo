/**
 * What becomes of a bag the character never went back for: other adventurers sell what it held, and one who
 * thinks well of the character gives the best of it back, once for each bag. Played through the engine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { readyProgress } from "../../test/game";

import type { DroppedBag, Durable, GameEvent, Item } from "./types";

import { BAGS, DAY, FIXED_STEP, STANDINGS } from "./balance";
import { ADVENTURERS } from "./economy/state";
import { Game, NO_CONTROLS } from "./engine";
import { plainShield, plainWeapon } from "./gear";
import { buyOffer, stockToday } from "./market";
import { worthOf } from "./prices";

/** What the lost bags of these tests hold, the most valuable neither first nor last. */
const HELD: ReadonlyArray<Durable> = [
	plainShield("wood", "wood"),
	plainWeapon("iron", "iron", "long-sword"),
	plainWeapon("steel", "steel", "long-sword"),
	plainShield("iron-shield", "iron"),
	{ ...plainWeapon("worn", "steel", "long-sword"), condition: 0.4 },
];

/** Lets some seconds pass, and answers what happened. */
function hold(game: Game, seconds: number, dodge = false): GameEvent[] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step({ ...NO_CONTROLS, dodge });
	return game.takeEvents();
}

/** Lets the night end where the character is. */
function dawn(game: Game): void {
	let { day } = game.progress;
	for (let steps = 0; game.progress.day === day && steps < 10; steps++) {
		game.progress.time = DAY.begins - 0.0001;
		hold(game, FIXED_STEP * 2);
	}
	expect(game.progress.day).toBe(day + 1);
	game.progress.requests.asked = [];
}

/** A character in the streets some days after losing bags, with at least so many of its pieces on sale. */
function afterLosing({ bags = 1, least = 2, reputation = STANDINGS.good as number } = {}): Game {
	for (let seed = 1; seed < 200; seed++) {
		let progress = { ...readyProgress(), coins: 100_000, reputation };
		let place = { floor: 1, x: 160, y: 120, crystals: 0, count: 0, coins: 0 };
		progress.bags = Array.from({ length: bags }, (_, room): DroppedBag => {
			let items = structuredClone(HELD).map((item): Item => ({
				...item,
				id: `${item.id}-${room}`,
			}));
			return { ...place, room, items };
		});
		let game = new Game(seed, progress);
		game.travelTo(0);
		for (let day = 0; day < 2; day++) dawn(game);
		let { found, lost } = game.progress.market;
		if (found.length >= least && lost.length === bags) return game;
	}
	throw new Error("no seed put enough on sale");
}

/** Talks to an adventurer until they have nothing more to say, and answers what they gave or keep. */
function talk(game: Game, id: (typeof ADVENTURERS)[number]) {
	let person = game.people.find((one) => one.id === id) ?? game.people[0]!;
	Object.assign(person, { id, goal: null, pause: 999 });
	game.people = [person];
	Object.assign(game.hero, { x: person.x + 18, y: person.y });
	hold(game, 0.02);
	let events = hold(game, 0.01, true);
	let returned = game.speech?.returned;
	expect(game.speech?.person).toBe(id);
	expect(events.map(({ kind }) => kind)).toEqual(
		returned === undefined ? ["talked"] : ["returned", "talked"],
	);
	hold(game, 0.02);
	hold(game, 0.01, true);
	expect(game.speech).toBeNull();
	return returned;
}

describe("what was lost and sold", () => {
	test.each(ADVENTURERS)("comes back with %s: the most valuable piece, off the shelf", (id) => {
		let game = afterLosing({ least: 3 });
		let { progress, seed } = game;
		let onSale = progress.market.found;
		let best = Math.max(...onSale.map(worthOf));
		let { coins } = progress;
		let returned = talk(game, id)!;

		expect(returned.isWaiting).toBe(false);
		expect(worthOf(returned.item)).toBe(best);
		expect(progress.bag.items).toEqual([returned.item]);
		expect(progress.coins).toBe(coins);
		let shelf = stockToday(seed, progress, "smith").filter(({ isFound }) => isFound);
		expect(shelf).toHaveLength(onSale.length - 1);
		expect(shelf.map(({ item }) => item.id)).not.toContain(returned.item.id);
	});

	test("comes back once for each bag, whoever is asked and however many days pass", () => {
		let game = afterLosing({ least: 3 });
		expect(talk(game, "adventurer-1")).toBeDefined();
		for (let day = 0; day < 4; day++) {
			for (let id of ADVENTURERS) expect(talk(game, id)).toBeUndefined();
			dawn(game);
		}
		expect(game.progress.bag.items).toHaveLength(1);
	});

	test("comes back once from each of two bags", () => {
		let game = afterLosing({ bags: 2, least: 4 });
		let isOnSale = (room: number) =>
			game.progress.market.found.some(({ id }) => id.endsWith(`-${room}`));
		let rooms = [0, 1].filter(isOnSale);
		let returned = ADVENTURERS.flatMap((id) => talk(game, id) ?? []);

		expect(returned).toHaveLength(rooms.length);
		expect(new Set(returned.map(({ item }) => item.id.at(-1))).size).toBe(rooms.length);
	});

	test.each([0, STANDINGS.neutral, STANDINGS.good - 1])(
		"stays on sale for a character with a reputation of %d",
		(reputation) => {
			let game = afterLosing({ reputation });
			for (let id of ADVENTURERS) expect(talk(game, id)).toBeUndefined();
			expect(game.progress.market.found.length).toBeGreaterThan(1);

			game.progress.reputation = STANDINGS.good;
			expect(talk(game, "adventurer-2")).toBeDefined();
		},
	);

	test("waits with the same friend while the bag is full, and off the shelf", () => {
		let game = afterLosing();
		let { progress } = game;
		let shelf = progress.market.found.length;
		progress.bag.items = Array.from({ length: BAGS.basic.slots }, (_, index) =>
			plainShield(`full-${index}`, "wood"),
		);
		let kept = talk(game, "adventurer-3")!;
		expect(kept.isWaiting).toBe(true);
		expect(progress.market.found).toHaveLength(shelf - 1);
		expect(progress.bag.items).toHaveLength(BAGS.basic.slots);

		dawn(game);
		progress.reputation = STANDINGS.neutral;
		expect(talk(game, "adventurer-1")).toBeUndefined();
		progress.bag.items.pop();
		expect(talk(game, "adventurer-3")).toEqual({ item: kept.item, isWaiting: false });
		expect(progress.bag.items.at(-1)).toEqual(kept.item);
		expect(talk(game, "adventurer-3")).toBeUndefined();
	});

	test("nothing comes back when the character bought it all first", () => {
		let game = afterLosing();
		let { progress, seed } = game;
		for (let { id } of progress.market.found) {
			expect(isSuccess(buyOffer(seed, progress, "smith", id))).toBe(true);
		}
		expect(talk(game, "adventurer-1")).toBeUndefined();
	});
});

test("a gift taken from a lost bag is never on sale", () => {
	for (let seed = 1; seed < 40; seed++) {
		let progress = readyProgress();
		let gift = { ...plainShield("gift", "wood"), isGift: true };
		progress.bags = [
			{ floor: 1, room: 0, x: 1, y: 1, crystals: 0, count: 0, coins: 0, items: [gift] },
		];
		let game = new Game(seed, progress);
		dawn(game);

		expect(progress.bags).toEqual([]);
		expect(progress.market.found).toEqual([]);
	}
});
