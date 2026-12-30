/**
 * The things a neighbor collects: asked for with a yes or a no, found one at a time away from everything
 * else, never in the bag, and paid and in sight once there are four.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";

import { inStreets, press, talkTo } from "../../../test/streets";
import { NO_CONTROLS } from "../engine";
import { isSolid } from "../floor";
import { isAskedAbout } from "../requests/placing";
import { newProgress } from "../start";

import { KEEPSAKES } from "./balance";
import { COLLECTORS, keepsakePay, keepsakeSign, wishOf } from "./keepsakes";
import { KEEPSAKE_IDS } from "./state";

/** Says yes to the first set. */
function accepted(): Game {
	let game = inStreets();
	talkTo(game, COLLECTORS.bells);
	expect(game.encounter).toEqual({ kind: "keepsake", set: "bells" });
	game.answerEncounter("accept");
	return game;
}

/** Goes to where the next one waits and picks it up. */
function find(game: Game): void {
	let next = game.progress.neighborhood.hunt!.next!;
	game.travelTo(next.floor);
	game.current = next.room;
	for (let room of game.rooms) room.foes = [];
	expect(isSolid(game.room, next.x, next.y)).toBe(false);
	expect(isAskedAbout(game, game.room)).toBe(true);
	Object.assign(game.hero, { x: next.x, y: next.y + 10 });
	game.step(NO_CONTROLS);
	expect(game.nearby()?.kind).toBe("keepsake");
	press(game);
}

describe("asking", () => {
	test("waits until the character has been down some floors", () => {
		let progress = { ...newProgress(), registered: true, day: 6 };
		expect(wishOf({ ...progress, deepest: KEEPSAKES.since - 1 })).toBeNull();
		expect(wishOf({ ...progress, deepest: KEEPSAKES.since })).toBe("bells");
		expect(keepsakeSign({ ...progress, deepest: 5 }, COLLECTORS.bells)).toBe("asks");
	});

	test("a no costs nothing, and they ask again another day", () => {
		let game = inStreets();
		let { coins } = game.progress;
		talkTo(game, COLLECTORS.bells);
		game.answerEncounter("close");
		expect(game.speech?.town).toMatchObject({ kind: "keepsake", says: "declined" });
		expect(game.progress).toMatchObject({ coins, neighborhood: { hunt: null } });
		expect(wishOf(game.progress)).toBeNull();
		expect(wishOf({ ...game.progress, day: game.progress.day + 1 })).toBe("bells");
	});
});

describe("finding", () => {
	test("goes one at a time to the whole set, with nothing in the bag", () => {
		let game = accepted();
		let bag = game.progress.bag.items.length;
		let floors: number[] = [];
		for (let found = 1; found <= KEEPSAKES.count; found++) {
			floors.push(game.progress.neighborhood.hunt!.next!.floor);
			find(game);
			expect(game.progress.neighborhood.hunt).toMatchObject({ found });
			expect(game.takeEvents().map(({ kind }) => kind)).toContain("keepsake");
		}
		expect(game.progress.bag.items).toHaveLength(bag);
		expect(game.progress.neighborhood.hunt!.next).toBeNull();
		for (let [index, floor] of floors.entries()) {
			expect(floor).toBeLessThanOrEqual(5);
			if (index > 0) expect(floor).not.toBe(floors[index - 1]);
		}
	});

	test("the same playthrough hides them in the same places", () => {
		let where = () => accepted().progress.neighborhood.hunt!.next;
		expect(where()).toEqual(where());
	});
});

describe("the whole set", () => {
	test("is paid once and stays in sight, and another is asked for some days later", () => {
		let game = accepted();
		game.progress.neighborhood.hunt = { set: "bells", found: KEEPSAKES.count, next: null };
		let { coins, reputation } = game.progress;
		expect(keepsakeSign(game.progress, COLLECTORS.bells)).toBe("due");
		let pay = keepsakePay(game.progress);
		expect(talkTo(game, COLLECTORS.bells)?.town).toMatchObject({ says: "thanks", pay });
		expect(game.progress.coins).toBe(coins + pay);
		expect(game.progress.reputation).toBeGreaterThan(reputation);
		expect(game.progress.neighborhood).toMatchObject({ hunt: null, whole: ["bells"] });
		let { day } = game.progress;
		expect(wishOf(game.progress)).toBeNull();
		expect(wishOf({ ...game.progress, day: day + KEEPSAKES.rest })).toBe("plates");
	});

	test("nobody asks for more once they all are", () => {
		let { progress } = inStreets();
		progress.neighborhood.whole = [...KEEPSAKE_IDS];
		expect(wishOf(progress)).toBeNull();
	});
});
