/**
 * What hunting one kind a lot does: it keeps away for some days and comes back by itself, no room is emptier for it, its
 * food may fill a floor now and then, and a playthrough from before all this opens as it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parse } from "remix/data-schema";
import { describe, expect, test } from "vitest";

import type { EconomyProgress } from "../economy/state";
import type { FoeSpecies, Progress } from "../types";

import { goDown, readyProgress } from "../../../test/game";
import { STIRRINGS } from "../economy/balance";
import { passDay } from "../economy/day";
import { ECONOMY, newEconomy } from "../economy/state";
import { Game } from "../engine";
import { furnishFloor } from "../floors";
import { createFoe } from "../foes/create";
import { speciesIn } from "../stirring";

import { WILD } from "./balance";
import { foodOf } from "./chains";
import { placeLife } from "./placing";
import { noteHunted, scarceFor } from "./wild";

/** A playthrough some days in, which has hunted some of a kind. */
function hunting(species: FoeSpecies, count: number, wild: Partial<EconomyProgress["wild"]> = {}) {
	let economy = newEconomy();
	economy.wild = { ...economy.wild, hunted: [{ species, count }], ...wild };
	return { ...readyProgress(), day: 12, deepest: 8, economy } satisfies Progress;
}

/** Passes a night. */
function sleep(progress: Progress, seed = 3): Progress {
	let next = { ...progress, day: progress.day + 1 };
	let { account } = passDay(next, {
		seed,
		speciesAt: speciesIn(seed, next),
		isInTown: true,
		owns: () => true,
	});
	return account;
}

describe("a kind that is hunted a lot", () => {
	test("keeps away for some days and comes back by itself", () => {
		let progress = sleep(hunting("wolf", WILD.many));
		let days = 0;
		while (scarceFor(progress).includes("wolf")) {
			days++;
			progress = sleep(progress);
		}
		expect(days).toBe(WILD.lasts);
		expect(progress.economy.wild).toMatchObject({ hunted: [], scarce: [] });
	});

	test("stays when fewer fall, and they are forgotten", () => {
		let progress = sleep(hunting("wolf", WILD.many - 1));
		expect(progress.economy.wild.scarce).toEqual([]);
		for (let night = 0; night < 8; night++) progress = sleep(progress);
		expect(progress.economy.wild.hunted).toEqual([]);
	});

	test("waits for whoever has a job to hunt it", () => {
		let progress = sleep(hunting("wolf", WILD.many));
		let goal = { kind: "hunt", species: "wolf", count: 5 } as const;
		progress.jobs = { ...progress.jobs, taken: { id: "a", goal, pay: 1, due: 20, done: 0 } };
		expect(scarceFor(progress)).toEqual([]);
	});

	test("waits for whoever hunts it for somebody of the town", () => {
		let progress = sleep(hunting("wolf", WILD.many));
		let goal = { kind: "bring", part: "hide", species: "wolf", count: 5 } as const;
		let request = { id: "a", from: "neighbor-6", tale: 3, floor: 2, goal, pay: 1 } as const;
		progress.requests.taken = [{ ...request, spot: null, isDone: false }];
		expect(scarceFor(progress)).toEqual([]);
	});

	test("counts only those that were there by themselves", () => {
		let game = new Game(3, readyProgress());
		goDown(game);
		let foe = createFoe(1, "wolf", { x: 0, y: 0 });
		noteHunted(game, foe);
		noteHunted(game, Object.assign(createFoe(2, "wolf", { x: 0, y: 0 }), { isHorde: true }));
		noteHunted(game, createFoe(3, "skeleton", { x: 0, y: 0 }));
		expect(game.progress.economy.wild.hunted).toEqual([{ species: "wolf", count: 1 }]);
	});
});

describe("the floors", () => {
	test("have fewer of it, and no room is emptier", () => {
		let progress = readyProgress();
		let [usual, thinned] = [0, 0];
		for (let seed = 1; seed <= 6; seed++) {
			for (let floor = 1; floor <= 4; floor++) {
				let [plain, rooms] = [0, 1].map(() => furnishFloor(seed, progress, floor));
				placeLife(seed, progress, { floor, rooms: plain!, scarce: [] });
				placeLife(seed, progress, { floor, rooms: rooms!, scarce: ["wasp"] });
				for (let [id, room] of rooms!.entries()) {
					let before = plain![id]!.foes;
					let wasps = (foes: typeof before) =>
						foes.filter(({ species }) => species === "wasp").length;
					usual += wasps(before);
					thinned += wasps(room.foes);
					expect(room.fixtures).toEqual(plain![id]!.fixtures);
				}
				let bare = furnishFloor(seed, progress, floor);
				for (let [id, room] of rooms!.entries()) {
					expect(room.foes.length).toBeGreaterThanOrEqual(bare[id]!.foes.length);
				}
			}
		}
		expect(thinned).toBeLessThan(usual * 0.8);
		expect(thinned).toBeGreaterThan(0);
	});
});

describe("its food", () => {
	/** The first morning on which hunting wolves fills a floor, over several seeds. */
	function mornings(wild: Partial<EconomyProgress["wild"]> = {}) {
		return Array.from({ length: 30 }, (_, seed) =>
			sleep(hunting("wolf", WILD.many, wild), seed + 1),
		);
	}
	let ofFood = ({ economy }: Progress) =>
		economy.stirrings.filter(
			({ kind, species }) => kind === "outbreak" && foodOf("wolf").includes(species),
		);

	test("fills a floor some of the times, as any outbreak", () => {
		let forced = mornings().filter(({ economy }) => economy.wild.forced === 13);
		expect(forced.length).toBeGreaterThan(0);
		expect(forced.length).toBeLessThan(30);
		for (let progress of forced) {
			expect(ofFood(progress)).toHaveLength(1);
			expect(ofFood(progress)[0]).toMatchObject({ id: "outbreak-13", isPosted: false });
		}
	});

	test("does not do it again for some days", () => {
		let last = 13 - WILD.rests + 1;
		for (let { economy } of mornings({ forced: last })) expect(economy.wild.forced).toBe(last);
	});

	test("never makes more outbreaks than there can be", () => {
		for (let seed = 1; seed <= 10; seed++) {
			let progress: Progress = hunting("wolf", WILD.many);
			for (let night = 0; night < 30; night++) {
				progress = sleep(progress, seed);
				progress.economy.wild.hunted = [{ species: "wolf", count: WILD.many * 2 }];
				let outbreaks = progress.economy.stirrings.filter(({ kind }) => kind === "outbreak");
				expect(outbreaks.length).toBeLessThanOrEqual(STIRRINGS.atOnce);
			}
		}
	});
});

test("a playthrough saved before there was any of it opens with nothing hunted", () => {
	let { wild, ...old } = newEconomy();
	expect(parse(ECONOMY, old).wild).toEqual(wild);
});
