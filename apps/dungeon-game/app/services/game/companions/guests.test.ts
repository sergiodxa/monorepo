/**
 * Whoever comes along because they asked for help: the place they take, what they never cost, where they wait
 * and when they stop being there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { goDown, growthAt, readyProgress } from "../../../test/game";
import { Game, NO_CONTROLS } from "../engine";
import { DEFAULT_LOOK } from "../look";
import { readSave, SAVE_VERSION } from "../save";

import { companionsOf } from "./company";
import { endContracts, keepShare } from "./contract";
import { bringGuest, guestRefusal, sendGuestBack } from "./guests";
import { offersToday } from "./hiring";
import { isGuest, isHired, noCompany, trustOf } from "./state";

/** A playthrough at home, already some floors deep and with a poor name at the Guild. */
function atHome(): Game {
	let progress = { ...readyProgress(), deepest: 6, reputation: 0, growth: growthAt(3) };
	progress.company = noCompany();
	return new Game(7, progress);
}

/** Leaves the home for the streets. */
function goOut(game: Game): void {
	let door = game.room.fixtures.find(({ kind }) => kind === "door")!;
	Object.assign(game.hero, { x: door.x, y: door.y - 8 });
	for (let dodge of [false, true, false]) game.step({ ...NO_CONTROLS, dodge });
	expect(game.place).toBe("town");
}

describe("a guest", () => {
	test("costs nothing, keeps no crystals and comes down to fight", () => {
		let game = atHome();
		let { coins } = game.progress;
		expect(bringGuest(game, "adventurer-1", "request-3")).toBeNull();
		expect(game.progress.coins).toBe(coins);
		expect(isGuest(game.progress, "adventurer-1")).toBe(true);
		goDown(game);
		expect(companionsOf(game).map(({ mate }) => mate.who)).toEqual(["adventurer-1"]);
		expect(keepShare(game.progress, 100)).toBe(100);
	});

	test("beside somebody hired leaves only the hired one with a share", () => {
		let game = atHome();
		game.progress.company.hired = [{ who: "adventurer-2", paid: 10, day: 1 }];
		let alone = keepShare(game.progress, 100);
		game.progress.company.owed = 0;
		bringGuest(game, "adventurer-1", "request-3");
		expect(keepShare(game.progress, 100)).toBe(alone);
		expect(alone).toBeLessThan(100);
	});

	test("takes one of the two places whatever the name of the character, and no more", () => {
		let game = atHome();
		expect(bringGuest(game, "adventurer-1", "request-1")).toBeNull();
		expect(bringGuest(game, "adventurer-1", "request-2")).toBe("away");
		expect(bringGuest(game, "adventurer-2", "request-2")).toBeNull();
		expect(bringGuest(game, "adventurer-3", "request-3")).toBe("full");
		expect(game.progress.company.hired).toHaveLength(2);
	});

	test("resting at the Guild, or with the character already below, cannot come", () => {
		let game = atHome();
		let { day } = game.progress;
		game.progress.company.resting = [{ who: "adventurer-4", from: day, until: day + 3 }];
		expect(guestRefusal(game.progress, "adventurer-4")).toBe("away");
		goDown(game);
		expect(bringGuest(game, "adventurer-1", "request-1")).toBe("away");
	});

	test("asked in the streets walks to the way down, and waits there from then on", () => {
		let game = atHome();
		goOut(game);
		let who = game.people.find(({ id }) => id.startsWith("adventurer"))!.id as "adventurer-1";
		expect(bringGuest(game, who, "request-1")).toBeNull();
		for (let i = 0; i < 60 * 40; i++) game.step(NO_CONTROLS);
		let way = game.room.fixtures.find(({ kind }) => kind === "dungeon")!;
		let waiting = game.people.filter(({ id }) => id === who);
		expect(waiting).toHaveLength(1);
		expect(Math.hypot(waiting[0]!.x - way.x, waiting[0]!.y - way.y)).toBeLessThan(90);
	});

	test("goes back to their day when the request is given up in town", () => {
		let game = atHome();
		bringGuest(game, "adventurer-1", "request-1");
		expect(sendGuestBack(game, "request-2")).toBe(false);
		expect(sendGuestBack(game, "request-1")).toBe(true);
		expect(isHired(game.progress, "adventurer-1")).toBe(false);
	});

	test("leaves with the trip, which counts for their trust", () => {
		let game = atHome();
		for (let trip = 0; trip < 2; trip++) {
			bringGuest(game, "adventurer-1", `request-${trip}`);
			endContracts(game, { floors: 3, hasFallen: false });
			expect(isHired(game.progress, "adventurer-1")).toBe(false);
		}
		expect(trustOf(game.progress, "adventurer-1")).toBe(1);
	});

	test("is still a guest in a playthrough opened again, and whoever was hired before is not", async () => {
		let game = atHome();
		game.progress.company.hired = [{ who: "adventurer-2", paid: 10, day: 1 }];
		bringGuest(game, "adventurer-1", "request-1");
		let { progress, seed } = game;
		let written = { version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress };
		let read = await readSave(JSON.stringify(written));
		if (!isSuccess(read)) throw read.error;
		let opened = read.data.progress;
		expect(opened.company.hired[1]).toMatchObject({ who: "adventurer-1", guestOf: "request-1" });
		expect(isGuest(opened, "adventurer-1")).toBe(true);
		expect(isGuest(opened, "adventurer-2")).toBe(false);
	});

	test("shows on the board as one", () => {
		let game = atHome();
		bringGuest(game, "adventurer-1", "request-1");
		let offer = offersToday(game).find(({ who }) => who === "adventurer-1");
		expect(offer).toMatchObject({ isHired: true, isGuest: true });
	});
});
