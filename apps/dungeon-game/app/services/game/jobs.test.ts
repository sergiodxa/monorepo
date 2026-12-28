/**
 * The Guild's jobs and the reputation they move: what the board offers, how each kind of job is done and
 * missed through play, what a standing does to prices, and that no reputation leaves anyone stuck.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { goDown, goHome, PLACE, readyProgress } from "../../test/game";

import type { Standing } from "./reputation";
import type { TradeError } from "./trade";
import type { FoeSpecies, GameEvent, Job, JobGoal, Progress } from "./types";

import {
	CRYSTAL_VALUES,
	FIXED_STEP,
	GEAR_PRICES,
	ITEM_PRICES,
	PAINT_PRICE,
	REPUTATION,
	STANDINGS,
} from "./balance";
import { Game, NO_CONTROLS } from "./engine";
import { createFoe } from "./floor";
import { speciesOn } from "./foes/parties";
import { giveUp, goalCount, handIn, isDone, jobsToday, takeJob } from "./jobs";
import { STANDING_ORDER, standingOf } from "./reputation";
import {
	buyGear,
	crystalsWorth,
	gearPrice,
	itemPrice,
	paintPrice,
	repairPrice,
	takeUsed,
} from "./trade";
import { stratumOf } from "./world/strata";

/** Runs the game for some seconds with nothing held, and answers what happened. */
function wait(game: Game, seconds: number): GameEvent["kind"][] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step(NO_CONTROLS);
	return game.takeEvents().map((event) => event.kind);
}

/** Uses what is beside the character. */
function use(game: Game): GameEvent["kind"][] {
	game.step({ ...NO_CONTROLS, dodge: true });
	return wait(game, 0.01);
}

/** Sleeps in the bed at home. */
function sleep(game: Game): GameEvent["kind"][] {
	wait(game, 0.02);
	let bed = game.room.fixtures.find(({ kind }) => kind === "bed")!;
	Object.assign(game.hero, { x: bed.x + 20, y: bed.y + 6 });
	return use(game);
}

/** A progress that has reached a floor. */
function reached(deepest: number, change: Partial<Progress> = {}): Progress {
	return { ...readyProgress(), deepest, ...change };
}

/** A playthrough with a job taken, already on an empty floor 1. */
function working(goal: JobGoal, due = 3): Game {
	let game = new Game(3, readyProgress());
	takeJob(game.progress, { id: "1-1", goal, pay: 50, due });
	goDown(game);
	for (let room of game.rooms) room.foes = [];
	game.takeEvents();
	return game;
}

/** Why something was refused. */
function reasonOf(result: Result<number, TradeError>): string | null {
	return isFailure(result) ? result.error.reason : null;
}

/** Who lives on a floor of a new playthrough. */
function speciesOf(seed: number, floor: number): FoeSpecies[] {
	return speciesOn(stratumOf(seed, floor, readyProgress().world), floor);
}

/** Every board of the first days for a character who has reached a floor. */
function boards(deepest: number): Job[][] {
	return Array.from({ length: 60 }, (_, day) => jobsToday(day % 7, reached(deepest, { day })));
}

describe("the board", () => {
	test("has the same three jobs all day, and others the next", () => {
		let progress = reached(5);
		let today = jobsToday(3, progress);

		expect(today).toHaveLength(3);
		expect(new Set(today.map(({ id }) => id)).size).toBe(3);
		expect(jobsToday(3, structuredClone(progress))).toEqual(today);
		expect(jobsToday(3, { ...progress, day: 2 })).not.toEqual(today);
	});

	test("going deeper during the day leaves today's jobs as they are", () => {
		let game = new Game(3, readyProgress());
		let today = jobsToday(3, game.progress);
		goDown(game);
		game.progress.deepest = 9;

		expect(jobsToday(3, game.progress)).toEqual(today);
	});

	test.each([0, 1, 2, 3, 5, 8, 14])("fits a character who has reached floor %i", (deepest) => {
		let known = Array.from({ length: 7 }, (_, seed) =>
			speciesOf(seed, Math.max(1, deepest)),
		).flat();
		let near = Array.from({ length: 7 }, (_, seed) => speciesOf(seed, 1)).flat();
		for (let [basic, ...others] of boards(deepest)) {
			if (basic!.goal.kind === "hunt") expect(near).toContain(basic!.goal.species);
			expect(basic!.goal.kind).not.toBe("depth");
			expect(basic!.pay).toBeLessThanOrEqual(50);
			for (let { due, goal, pay } of others) {
				if (goal.kind === "hunt") expect(known).toContain(goal.species);
				if (goal.kind === "depth") expect(goal.floor).toBeLessThanOrEqual(Math.max(2, deepest + 1));
				expect(goalCount(goal)).toBeGreaterThan(0);
				expect(pay).toBeGreaterThanOrEqual(basic!.pay);
				expect(due).toBeGreaterThan(0);
			}
		}
	});

	test("one at a time, and a taken one leaves the board", () => {
		let progress = reached(4);
		let [first, second] = jobsToday(3, progress);
		expect(isSuccess(takeJob(progress, first!))).toBe(true);

		expect(reasonOf(takeJob(progress, second!))).toBe("busy");
		expect(jobsToday(3, progress).map(({ id }) => id)).not.toContain(first!.id);
		giveUp(progress);
		expect(reasonOf(takeJob(progress, first!))).toBe("nothing");
		expect(jobsToday(3, progress)).toHaveLength(2);
	});
});

describe("doing a job", () => {
	test("a hunt counts its own species as it falls, and says once that it is ready", () => {
		let game = working({ kind: "hunt", species: "bat", count: 2 });
		let events: GameEvent["kind"][] = [];
		for (let species of ["bat", "skeleton", "bat", "bat"] as const) {
			let foe = createFoe(1, species, { x: 160, y: 90 });
			foe.armor.condition = 0;
			game.room.foes = [foe];
			game.strikeFoe(foe, { power: 9, direction: { x: 0, y: -1 } });
			events.push(...wait(game, 0.02));
		}

		expect(events.filter((kind) => kind === "fell")).toHaveLength(4);
		expect(events.filter((kind) => kind === "job-ready")).toHaveLength(1);
		expect(game.progress.jobs.taken?.done).toBe(2);
	});

	test("crystals count once they are out, and those lost in a fall do not", () => {
		let game = working({ kind: "crystals", count: CRYSTAL_VALUES[2] });
		game.room.crystals.push({ x: game.hero.x, y: game.hero.y, size: 2, time: 1 });
		wait(game, 0.05);
		expect(game.carried).toBe(CRYSTAL_VALUES[2]);
		expect(game.progress.jobs.taken?.done).toBe(0);
		game.progress.belt.stones = 1;
		game.recall();
		expect(wait(game, 0.02)).toContain("job-ready");

		let fallen = working({ kind: "crystals", count: 5 });
		fallen.carried = 20;
		fallen.hero.wounds = 2;
		fallen.progress.gear.body = null;
		fallen.strikeHero({ power: 99, direction: { x: 1, y: 0 } });
		expect(wait(fallen, 3)).not.toContain("job-ready");
		expect(fallen).toMatchObject({
			building: "church",
			progress: { jobs: { taken: { done: 0 } } },
		});
	});

	test("a floor counts on arriving", () => {
		let game = working({ kind: "depth", floor: 2 });
		let end = game.rooms.findIndex((room) =>
			room.fixtures.some(({ kind }) => kind === "stairs-down"),
		);
		let stairs = game.rooms[end]!.fixtures.find(({ kind }) => kind === "stairs-down")!;
		game.rooms[0]!.fixtures = [stairs];
		Object.assign(game.hero, { x: stairs.x, y: stairs.y + 14 });

		expect(use(game)).toContain("job-ready");
		expect(game.floor).toBe(2);
	});

	test("is paid at the counter once it is done, and the town thinks better of the character", () => {
		let progress = readyProgress();
		expect(reasonOf(handIn(progress))).toBe("nothing");
		let goal = { kind: "hunt", species: "bat", count: 2 } as const;
		takeJob(progress, { id: "1-1", goal, pay: 50, due: 3 });
		expect(reasonOf(handIn(progress))).toBe("unfinished");
		progress.jobs.taken!.done = 2;
		expect(isDone(progress.jobs.taken)).toBe(true);

		expect(isSuccess(handIn(progress))).toBe(true);
		expect(progress).toMatchObject({ coins: 50, jobs: { taken: null } });
		expect(progress.reputation).toBe(REPUTATION.start + REPUTATION.job);
	});
});

describe("missing a job", () => {
	test("fails the morning after its last day, and costs more than giving it up", () => {
		let game = new Game(3, readyProgress());
		let goal = { kind: "depth", floor: 2 } as const;
		takeJob(game.progress, { id: "1-1", goal, pay: 50, due: 2 });
		expect(sleep(game)).not.toContain("job-failed");
		expect(game.progress.jobs.taken).not.toBeNull();
		expect(sleep(game)).toContain("job-failed");
		expect(game.progress.jobs.taken).toBeNull();
		expect(sleep(game)).not.toContain("job-failed");

		let quitter = readyProgress();
		expect(reasonOf(giveUp(quitter))).toBe("nothing");
		takeJob(quitter, { id: "1-1", goal, pay: 50, due: 2 });
		giveUp(quitter);
		expect(quitter.reputation).toBeLessThan(REPUTATION.start);
		expect(quitter.reputation).toBeGreaterThan(game.progress.reputation);
	});

	test("a rescue spends a day and keeps the job", () => {
		let game = working({ kind: "depth", floor: 5 });
		game.rescue();

		expect(game.progress.day).toBe(2);
		expect(game.progress.jobs.taken).not.toBeNull();
	});
});

describe("the standing", () => {
	test("changes at its own points, from bad to excellent", () => {
		for (let standing of STANDING_ORDER) expect(standingOf(STANDINGS[standing])).toBe(standing);
		expect(standingOf(STANDINGS.good - 1)).toBe("neutral");
		expect(standingOf(readyProgress().reputation)).toBe("neutral");
	});

	test("the reputation stays within 0 and 100", () => {
		let goal = { kind: "depth", floor: 1 } as const;
		let progress = readyProgress();
		for (let i = 0; i < 60; i++) {
			takeJob(progress, { id: `${i}-1`, goal, pay: 5, due: 9 });
			progress.jobs.taken!.done = 1;
			handIn(progress);
		}
		expect(progress.reputation).toBe(100);
		for (let i = 60; i < 160; i++) {
			takeJob(progress, { id: `${i}-1`, goal, pay: 5, due: 9 });
			giveUp(progress);
		}
		expect(progress.reputation).toBe(0);
	});

	test.each([
		["bad", 160],
		["neutral", 130],
		["good", 110],
		["excellent", 100],
	] as const)("a %s one pays %i for what is worth 100", (standing: Standing, price) => {
		let progress = { ...readyProgress(), reputation: STANDINGS[standing], crystals: 7 };
		let share = price / 130;
		progress.gear.right = null;
		progress.gear.body!.condition = 0.5;

		expect(gearPrice(progress, "sword", "steel", "right")).toBe(
			Math.round(GEAR_PRICES.sword.steel.buy * share),
		);
		expect(repairPrice(progress, "body")).toBe(
			Math.ceil(GEAR_PRICES.armor.leather.mend * share * 0.5),
		);
		expect(itemPrice("potion", progress)).toBe(Math.round(ITEM_PRICES.potion * share));
		expect(paintPrice(progress)).toBe(Math.round(PAINT_PRICE * share));
		expect(crystalsWorth(progress)).toBe(70);
	});

	test("orichalcum waits for a good one", () => {
		let progress = { ...readyProgress(), coins: 99_999, reputation: STANDINGS.good - 1 };
		expect(reasonOf(buyGear(progress, "sword", "orichalcum", "right"))).toBe("standing");
		expect(progress.coins).toBe(99_999);
		progress.reputation++;
		expect(isSuccess(buyGear(progress, "sword", "orichalcum", "right"))).toBe(true);
	});

	test("the worst one still finds a basic job every day and free pieces, and climbs back", () => {
		let game = new Game(3, { ...readyProgress(), reputation: 0, deepest: 9 });
		for (let kind of ["sword", "armor", "shield"] as const) {
			let { hand, slot } = PLACE[kind];
			game.progress.gear[slot] = null;
			expect(isSuccess(takeUsed(game.progress, kind, hand))).toBe(true);
		}
		let days = 0;
		while (standingOf(game.progress.reputation) === "bad") {
			let basic = jobsToday(3, game.progress).find(({ id }) => id.endsWith("-0"))!;
			takeJob(game.progress, basic);
			game.progress.jobs.taken!.done = goalCount(basic.goal);
			expect(isSuccess(handIn(game.progress))).toBe(true);
			sleep(game);
			days++;
		}

		expect(days).toBeLessThan(10);
		goDown(game);
		game.progress.belt.stones = 1;
		game.recall();
		goHome(game);
	});
});
