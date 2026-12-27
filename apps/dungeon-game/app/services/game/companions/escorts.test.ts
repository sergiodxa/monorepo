/**
 * A neighbor being taken to a floor, played through the steps of the engine: how they follow, what they do with
 * a foe close, how they fall and get up, and how the walk ends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../test/foes";
import type { Escorted } from "../allies/state";
import type { SavedTrip } from "../trip/save";
import type { GameEvent } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { goDown, growthAt, readyProgress } from "../../../test/game";
import { bringAllies, callAlly } from "../allies/company";
import { strikeAlly } from "../allies/hits";
import { chooseQuarry, wholeOfAlly } from "../allies/state";
import { FIXED_STEP } from "../balance";
import { Game, NO_CONTROLS } from "../engine";
import { sizeOf, STEPS, TILE } from "../floor";
import { mightAt } from "../foes/depth";
import { DEFAULT_LOOK } from "../look";
import { isBlocked } from "../movement";
import { TRAVELERS } from "../requests/tales";
import { readSave, SAVE_VERSION } from "../save";

import { ESCORT, KNEELING } from "./balance";
import { companionsOf } from "./company";
import { escortedOf, isEscortReady, joinEscort, partWithEscort } from "./escorts";
import { createCompanion } from "./mate";
import { noCompany } from "./state";

/** A room with a neighbor beside the character. */
function walkWith(foes: Fighter[] = [], floor = 5): { game: Game; ally: Escorted } {
	let game = createFight(foes, { floor });
	joinEscort(game, "neighbor-1");
	game.takeEvents();
	return { game, ally: escortedOf(game)! };
}

/** A foe that fights whoever it wants from where it stands. */
function keepThere(game: Game): void {
	let foe = firstFoe(game);
	foe.life = 1000;
	foe.action = { kind: "stagger", time: 0, length: 600, push: { x: 0, y: 0 } };
}

/** The game that opens from what is written of another, with its trip changed when a test asks for it. */
async function reopen(game: Game, change = (trip: SavedTrip) => trip): Promise<Game> {
	let { progress, seed } = game;
	let trip = change(structuredClone(game.describeTrip()!));
	let written = { version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip };
	let read = await readSave(JSON.stringify(written));
	if (!isSuccess(read)) throw read.error;
	return new Game(read.data.seed, read.data.progress, { trip: read.data.trip });
}

/** Plays steps and gathers what happened. */
function play(game: Game, seconds: number, controls = NO_CONTROLS): GameEvent[] {
	let events: GameEvent[] = [];
	for (let i = 0; i < seconds / FIXED_STEP; i++) {
		game.step(controls);
		events.push(...game.takeEvents());
	}
	return events;
}

describe("on the way", () => {
	test("there is one at a time, who takes no place of the companions", () => {
		let { game } = walkWith();
		joinEscort(game, "neighbor-2");
		expect(game.allies).toHaveLength(1);
		expect(companionsOf(game)).toHaveLength(0);
	});

	test("they follow a few steps behind", () => {
		let { game, ally } = walkWith();
		Object.assign(game.hero, { x: 60, y: 60 });
		Object.assign(ally, { x: 240, y: 160 });
		run(game, 4);
		let far = Math.hypot(ally.x - game.hero.x, ally.y - game.hero.y);
		expect(far).toBeLessThanOrEqual(ESCORT.behind + 2);
		expect(far).toBeGreaterThan(15);
	});

	test("a foe never dies nor wakes by them", () => {
		let { game } = walkWith([{ species: "skeleton", at: { x: 230, y: 60 } }]);
		let foe = firstFoe(game);
		let { life } = foe;
		Object.assign(game.hero, { x: 60, y: 160 });
		foe.action = { kind: "idle", time: 0 };
		Object.assign(escortedOf(game)!, { x: 220, y: 80 });
		game.step(NO_CONTROLS);
		expect(firstFoe(game).action.kind).toBe("idle");
		foe.action = { kind: "hunt", time: 0 };
		play(game, 5);
		expect(foe.life).toBe(life);
	});

	test("they crouch with a foe close, and get up once it is gone", () => {
		let { ally, game } = walkWith([{ species: "skeleton", at: { x: 160, y: 60 } }]);
		keepThere(game);
		Object.assign(ally, { x: 160, y: 60 + ESCORT.cowers - 6 });
		Object.assign(game.hero, { x: 160, y: 130 });
		let events = play(game, 0.2);
		expect(ally.action.kind).toBe("crouch");
		expect(events).toContainEqual(expect.objectContaining({ moment: "foe-near" }));
		game.room.foes = [];
		play(game, 2);
		expect(ally.action.kind).toBe("free");
	});

	test("they never stay behind for being down", () => {
		let { ally, game } = walkWith([{ species: "skeleton", at: { x: 60, y: 60 } }]);
		keepThere(game);
		Object.assign(ally, { x: 60, y: 90 });
		Object.assign(game.hero, { x: 260, y: 160 });
		play(game, 5);
		expect(Math.hypot(ally.x - game.hero.x, ally.y - game.hero.y)).toBeLessThan(ESCORT.leaves);
	});

	test("foes go for them less than for the character, and less still when they are down", () => {
		let { ally, game } = walkWith([{ species: "skeleton", at: { x: 160, y: 60 } }]);
		let foe = firstFoe(game);
		Object.assign(game.hero, { x: 160, y: 160 });
		Object.assign(ally, { x: 160, y: 60 + 80 });
		expect(chooseQuarry(game, foe, game.hero)).toBe(game.hero);
		Object.assign(ally, { x: 160, y: 60 + 30 });
		expect(chooseQuarry(game, foe, game.hero)).toBe(ally);
	});
});

describe("a fall", () => {
	test("takes a few blows on any floor", () => {
		for (let floor of [1, 12, 60]) {
			let { ally, game } = walkWith([], floor);
			expect(wholeOfAlly(game, ally) / mightAt(floor)).toBeCloseTo(ESCORT.life, 5);
		}
	});

	test("leaves them on their knees, and the character can help them up once", () => {
		let { ally, game } = walkWith();
		strikeAlly(game, ally, { power: 1e6, direction: { x: 0, y: -1 } });
		expect(ally.action.kind).toBe("kneel");
		Object.assign(game.hero, { x: ally.x + 12, y: ally.y });
		game.step(NO_CONTROLS);
		let events = play(game, KNEELING.helps + 0.2, { ...NO_CONTROLS, dodge: true });
		expect(events).toContainEqual(
			expect.objectContaining({ kind: "helped-up", who: "neighbor-1" }),
		);
		expect(ally.life).toBeGreaterThan(0.3);
		expect(ally.mate.wasHelped).toBe(true);
	});

	test("without help has the Guild take them home", () => {
		let { ally, game } = walkWith();
		ally.life = 0;
		ally.action = { kind: "kneel", time: 0 };
		let events = play(game, KNEELING.lasts + 0.5);
		expect(events).toContainEqual(
			expect.objectContaining({ kind: "companion-left", who: "neighbor-1", parting: "hurt" }),
		);
		expect(game.allies).toHaveLength(0);
		expect(game.progress.company.resting).toEqual([]);
	});

	test("is not left behind for the next room", () => {
		let { ally, game } = walkWith();
		ally.action = { kind: "kneel", time: 1 };
		bringAllies(game);
		expect(escortedOf(game)).toBeNull();
		expect(game.takeEvents()).toContainEqual(expect.objectContaining({ parting: "hurt" }));
	});
});

describe("the end of the walk", () => {
	test("has them say so, stay a moment and go home", () => {
		let { ally, game } = walkWith();
		expect(isEscortReady(game)).toBe(true);
		expect(partWithEscort(game)).toBe(true);
		let events = game.takeEvents();
		expect(events).toContainEqual(expect.objectContaining({ moment: "arriving" }));
		expect(events).toContainEqual(expect.objectContaining({ parting: "done" }));
		expect(escortedOf(game)).toBeNull();
		expect(partWithEscort(game)).toBe(false);
		expect(game.allies).toContain(ally);
		play(game, ESCORT.stays + 0.2);
		expect(game.allies).toHaveLength(0);
	});

	test("waits for them to be near and on their feet", () => {
		let { ally, game } = walkWith();
		Object.assign(ally, { x: game.hero.x + ESCORT.arrives + 5 });
		expect(isEscortReady(game)).toBe(false);
		Object.assign(ally, { x: game.hero.x, action: { kind: "kneel", time: 0 } });
		expect(isEscortReady(game)).toBe(false);
	});

	test("comes too when the character is taken home", () => {
		let game = new Game(7, { ...readyProgress(), deepest: 6, growth: growthAt(3) });
		goDown(game);
		joinEscort(game, "neighbor-4");
		game.hero.action = { kind: "fallen", time: 0 };
		play(game, 0.1);
		game.rescue();
		expect(escortedOf(game)).toBeNull();
	});
});

describe("a saved trip", () => {
	test("keeps them as they were", async () => {
		let game = new Game(7, { ...readyProgress(), deepest: 6, growth: growthAt(3) });
		goDown(game);
		joinEscort(game, "neighbor-4");
		let ally = escortedOf(game)!;
		ally.life = 0.5;
		ally.mate.wasHelped = true;
		let next = await reopen(game);
		expect(escortedOf(next)).toMatchObject({
			life: 0.5,
			x: ally.x,
			y: ally.y,
			mate: { who: "neighbor-4", wasHelped: true },
		});
	});

	test("from before anybody asked has nobody", async () => {
		let game = new Game(7, { ...readyProgress(), deepest: 6, growth: growthAt(3) });
		goDown(game);
		expect(game.describeTrip()).not.toHaveProperty("escort");
		expect(escortedOf(await reopen(game))).toBeNull();
	});
});

describe("everybody at once", () => {
	test("two companions, three allies and a neighbor go through every door of a floor without a wall or a jam", () => {
		let progress = { ...readyProgress(), deepest: 6, growth: growthAt(3) };
		progress.company = noCompany();
		let game = new Game(7, progress);
		game.travelTo(6);
		for (let who of ["adventurer-1", "adventurer-2"] as const) {
			game.progress.company.hired.push({ who, paid: 0, day: 1 });
			game.allies.push(createCompanion(who, game.hero, "test"));
		}
		joinEscort(game, TRAVELERS[0]);
		for (let kind of ["warrior", "archer", "mage"] as const) {
			callAlly(game, kind, game.hero, { isWoven: false, level: 1 });
		}
		for (let ally of game.allies) if (ally.mate === null) ally.left = Infinity;
		for (let { foes } of game.rooms) foes.length = 0;
		let crossed = 0;
		for (let [index, room] of game.rooms.entries()) {
			for (let side of Object.keys(room.doors) as (keyof typeof STEPS)[]) {
				let next = room.doors[side];
				if (next === undefined) continue;
				let { columns, rows } = sizeOf(room);
				let way = STEPS[side];
				game.current = index;
				for (let ally of game.allies) ally.life = 1;
				Object.assign(game.hero, {
					x: (columns * TILE) / 2 + way.x * ((columns * TILE) / 2 - 24),
					y: (rows * TILE) / 2 + way.y * ((rows * TILE) / 2 - 24),
				});
				for (let i = 0; i < 90 && game.current === index; i++) {
					game.step({ ...NO_CONTROLS, move: way });
				}
				if (game.current === index) continue;
				crossed += 1;
				for (let i = 0; i < 60; i++) {
					game.step({ ...NO_CONTROLS, move: way });
					for (let ally of game.allies) expect(isBlocked(game, ally)).toBe(false);
				}
				expect(game.allies.map(({ kind }) => kind).sort()).toEqual([
					"archer",
					"companion",
					"companion",
					"escorted",
					"mage",
					"warrior",
				]);
				let { x, y } = game.hero;
				for (let i = 0; i < 60; i++) {
					game.step({ ...NO_CONTROLS, move: { x: -way.x, y: -way.y } });
				}
				expect(Math.hypot(game.hero.x - x, game.hero.y - y)).toBeGreaterThan(20);
			}
		}
		expect(crossed).toBeGreaterThan(3);
	});
});
