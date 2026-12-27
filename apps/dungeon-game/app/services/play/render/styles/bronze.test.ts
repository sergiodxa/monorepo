/**
 * What a room shows and makes heard of its belts: slats that go the way each one carries, as fast as it carries, and a
 * rattle for whoever is close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Belts } from "~/app/services/game/styles/bronze/belts";
import type { RoomWorld } from "~/app/services/game/world/types";

import { FIXED_STEP } from "~/app/services/game/balance";
import { TILE } from "~/app/services/game/floor";
import { BELT } from "~/app/services/game/styles/bronze/belts";
import { startGame } from "~/app/test/game";
import { BRONZE_LOOK } from "~/resources/art/styles/bronze/look";

import { BRONZE_STAGE } from "./bronze";
import { hearDetail } from "./draw";

/** A belt that goes to the right near the top and one that goes up on the right. */
const BELTS: Belts = {
	belts: [
		{ along: "x", line: 4, from: 3, to: 7, way: 1 },
		{ along: "y", line: 15, from: 4, to: 8, way: -1 },
	],
};

/** The names of the tiles the belts put at a time. */
function shownAt(clock: number): string[] {
	let names: string[] = [];
	let put = (tile: string) => names.push(tile);
	let shown = { clock, laid: BELTS, spent: [], put } as unknown as Parameters<
		NonNullable<typeof BRONZE_STAGE.standing>
	>[1];
	for (let { draw } of BRONZE_STAGE.standing!({} as never, shown)) draw();
	return names;
}

/** What is heard in two seconds from a height of the room. */
function heard(y: number) {
	let game = startGame(1);
	Object.assign(game.hero, { x: 5.5 * TILE, y });
	game.room.world = {
		detail: { style: "bronze", laid: BELTS, spent: [] },
	} as unknown as RoomWorld;
	let sounds = [];
	for (let time = 0; time < 2; time += FIXED_STEP)
		sounds.push(...hearDetail(game, time, time + FIXED_STEP));
	return sounds;
}

test("each belt shows its way with tiles the style has drawn, and a roller at each end", () => {
	let { tiles } = BRONZE_LOOK!.draw();
	let names = [0, 0.1, 0.2, 0.3].flatMap(shownAt);
	expect(names.filter((name) => tiles[name] === undefined)).toEqual([]);
	expect(shownAt(0)).toEqual([
		...Array.from({ length: 5 }, () => "belt-right-0"),
		"roller-left",
		"roller-right",
		...Array.from({ length: 5 }, () => "belt-up-0"),
		"roller-up",
		"roller-down",
	]);
});

test("the slats move as fast as they carry", () => {
	let slat = 8 / BELT.speed;
	expect(shownAt(slat * 0.3)[0]).toBe("belt-right-1");
	expect(shownAt(slat * 1.01)[0]).toBe("belt-right-0");
});

test("a belt rattles for whoever is close, and is silent from far away", () => {
	let near = heard(5 * TILE);
	expect(near.length).toBeGreaterThan(1);
	expect(new Set(near.map(([name]) => name))).toEqual(new Set(["bronze-belt"]));
	expect(heard(10.5 * TILE)).toEqual([]);
});
