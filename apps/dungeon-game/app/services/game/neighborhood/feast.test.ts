/**
 * The feast comes back on its days whatever the character did, brings out its tables and its lanterns for one
 * day, gives one small thing, and has whoever was helped since the last one bring something.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";

import { inStreets, talkTo, useAt } from "../../../test/streets";
import { NEIGHBORS } from "../bestiary/state";
import { isSolid, TILE } from "../floor";
import { hasNews, noticesToday, readNotices } from "../notices";
import { newProgress } from "../start";
import { TOWN_GROUND } from "../town";

import { FEAST } from "./balance";
import { hostsOf, isFeast, nextFeast, noteHelped } from "./feast";
import { FEAST_PLACES, FEAST_TABLES } from "./square";

/** The seats at the tables of today. */
function seats({ services }: Game) {
	return services.filter(({ kind }) => kind === "feast");
}

describe("its days", () => {
	test("comes back every so many days, and lasts one", () => {
		let days = Array.from({ length: 60 }, (_, day) => day + 1).filter(isFeast);
		expect(days).toEqual([12, 28, 44, 60]);
		expect(nextFeast(13)).toBe(28);
		expect(nextFeast(28)).toBe(28);
	});

	test("is on the board some days ahead, once for each feast", () => {
		let { first, told } = FEAST;
		let at = (day: number) => ({ ...newProgress(), day });
		let kinds = (day: number) => noticesToday(7, at(day)).map(({ kind }) => kind);
		expect(kinds(first - told - 1)).not.toContain("feast");
		expect(kinds(first - told)).toContain("feast");
		expect(kinds(first)).toContain("feast");
		expect(kinds(first + 1)).not.toContain("feast");
		let progress = at(first - told);
		expect(hasNews(7, progress)).toBe(true);
		readNotices(7, progress);
		progress.day = first;
		expect(hasNews(7, progress)).toBe(false);
	});
});

describe("the square", () => {
	test("has solid tables on the day of the feast and on no other", () => {
		let [table] = FEAST_TABLES;
		let at = { x: (table.column + 1) * TILE, y: (table.row + 0.5) * TILE };
		expect(isSolid(inStreets({ day: 11 }).room, at.x, at.y)).toBe(false);
		let game = inStreets({ day: 12 });
		expect(isSolid(game.room, at.x, at.y)).toBe(true);
		expect(game.takeEvents().map(({ kind }) => kind)).toContain("feast");
	});

	test("leaves the street free, and everybody on free ground", () => {
		let { room } = inStreets({ day: 12 });
		for (let row = 15; row < 26; row++) {
			for (let column of [30, 31, 32]) {
				expect(isSolid(room, (column + 0.5) * TILE, (row + 0.5) * TILE)).toBe(false);
			}
		}
		for (let { column, row } of FEAST_PLACES) {
			expect(TOWN_GROUND[row]![column]).toBeDefined();
			let at = { x: (column + 0.5) * TILE, y: (row + 0.75) * TILE };
			expect(isSolid(room, at.x, at.y), `${column},${row}`).toBe(false);
		}
	});

	test("gathers the neighbors, and whoever was helped", () => {
		let game = inStreets({ day: 12 });
		let near = game.people.filter(({ x, y }) => Math.hypot(x - 31 * TILE, y - 19 * TILE) < 160);
		let neighbors = near.filter(({ id }) => id.startsWith("neighbor-"));
		expect(neighbors).toHaveLength(NEIGHBORS.length);
	});
});

describe("what it gives", () => {
	test("is one potion, once", () => {
		let game = inStreets({ day: 12 });
		game.progress.belt.potions = 0;
		game.takeEvents();
		useAt(game, seats(game)[0]!);
		expect(game.progress.belt.potions).toBe(1);
		expect(game.takeEvents()).toContainEqual(
			expect.objectContaining({ kind: "feasted", potions: 1 }),
		);
		useAt(game, seats(game)[1]!);
		expect(game.progress.belt.potions).toBe(1);
	});

	test("is some coins for whoever has no room for a potion", () => {
		let game = inStreets({ day: 12 });
		game.progress.belt.potions = 99;
		let { coins } = game.progress;
		useAt(game, seats(game)[0]!);
		expect(game.progress).toMatchObject({ coins: coins + FEAST.coins });
		expect(game.progress.belt.potions).toBe(99);
	});
});

describe("who brings something", () => {
	test("is whoever was helped since the last feast, each once", () => {
		let progress = { ...newProgress(), day: 9 };
		noteHelped(progress, "neighbor-2");
		progress.day = 14;
		noteHelped(progress, "adventurer-4");
		noteHelped(progress, "adventurer-4");
		expect(hostsOf({ ...progress, day: 12 })).toEqual(["neighbor-2", "adventurer-4"]);
		expect(hostsOf({ ...progress, day: 28 })).toEqual(["adventurer-4"]);
	});

	test("they tell it once, and a neighbor nobody helped has a word of their own", () => {
		let game = inStreets({ day: 12 });
		noteHelped(game.progress, "adventurer-4");
		expect(talkTo(game, "adventurer-4")?.town).toEqual({ kind: "feast", brings: "adventurer-4" });
		expect(talkTo(game, "adventurer-4")?.town).toBeUndefined();
		expect(talkTo(game, "neighbor-3")?.town).toMatchObject({ kind: "feast", brings: null });
		expect(talkTo(game, "adventurer-2")?.town).toBeUndefined();
	});
});
