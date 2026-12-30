/**
 * Bodies that get up when they are searched, played with the buttons: which ones do, how they fight, and
 * that what was on them is found once, whatever happens in the middle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createFight, run } from "../../test/foes";
import { growthAt, readyProgress } from "../../test/game";
import { ScriptedPlayer } from "../../test/scripted-player";

import type { Foe, Item } from "./types";

import { RISEN } from "./balance";
import { Game } from "./engine";
import { movesWith } from "./foes/adventurer";
import { createFoe } from "./foes/create";
import { movesOf } from "./foes/state";
import { plainArmor, plainShield, plainWeapon } from "./gear";
import { DEFAULT_LOOK } from "./look";
import { isBlocked } from "./movement";
import { isRestless, wakeWith } from "./risen";
import { readSave, SAVE_VERSION } from "./save";
import { WEAPON_KINDS } from "./types";

/** A game with an empty bag, already on a floor. */
function goTo(floor: number, seed: number): Game {
	let game = new Game(seed, { ...readyProgress(), hasGlow: true, growth: growthAt(9) });
	game.travelTo(floor);
	return game;
}

/** The body lying in the room. */
function bodyIn(game: Game) {
	return game.room.world!.fixtures.find(({ kind }) => kind === "fallen")!;
}

/** The body on its feet. */
function risenIn(game: Game): Foe | undefined {
	return game.room.foes.find(({ risen }) => risen !== undefined);
}

/** What lies on the floor of the room. */
function lootIn(game: Game): Item[] {
	return game.room.fixtures.flatMap(({ item, kind }) => (kind === "loot" ? (item ?? []) : []));
}

/** Stands beside the body of a floor, in a game where it gets up or stays down, as asked. */
function meet(floor: number, { rises }: { rises: boolean }): Game {
	for (let seed = 1; seed < 200; seed++) {
		let game = goTo(floor, seed);
		let room = game.rooms.find(
			({ id, world }) =>
				world!.fixtures.some(({ kind }) => kind === "fallen") &&
				isRestless(seed, { day: 1, floor, room: id }) === rises,
		);
		if (room === undefined) continue;
		game.current = room.id;
		room.visited = true;
		approach(game);
		return game;
	}
	throw new Error("No playthrough has such a body.");
}

/** Puts the character beside the body, on the side that is clear. */
function approach(game: Game): void {
	let { x, y } = bodyIn(game);
	let sides = [
		{ x, y: y + 16 },
		{ x: x - 16, y },
		{ x: x + 16, y },
	];
	Object.assign(
		game.hero,
		sides.find((side) => !isBlocked(game, side))!,
	);
	run(game, 0.05);
}

/** Presses the button that searches, and answers what happened. */
function search(game: Game) {
	return run(game, 0.02, { controls: { dodge: true } });
}

/** Knocks the risen body down. */
function beat(game: Game): void {
	let foe = risenIn(game)!;
	for (let hits = 0; hits < 50 && game.room.foes.includes(foe); hits++) {
		foe.shield = null;
		foe.armor.condition = 0;
		foe.action = { kind: "hunt", time: 0 };
		game.strikeFoe(foe, { power: 50, direction: { x: 0, y: 1 } });
	}
	expect(game.room.foes).not.toContain(foe);
}

/** Saves the game and opens it again, changing what was written when a test asks for it. */
async function reopen(game: Game, change: (stored: string) => string = (stored) => stored) {
	let { progress, seed } = game;
	let trip = game.describeTrip();
	let stored = JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip });
	let read = await readSave(change(stored));
	if (!isSuccess(read)) throw read.error;
	expect(read.data.trip).not.toBeNull();
	return new Game(read.data.seed, read.data.progress, { trip: read.data.trip });
}

describe("which bodies get up", () => {
	test("one in three from floor 4 on, the same all day and another the next", () => {
		let all = Array.from({ length: 3000 }, (_, index) => ({
			floor: 4 + (index % 70),
			room: index % 9,
			day: 1 + (index % 31),
		}));
		let restless = all.filter((where) => isRestless(7, where));

		expect(restless.length / all.length).toBeCloseTo(1 / 3, 1);
		expect(restless.every((where) => isRestless(7, where))).toBe(true);
		expect(all.some((where) => isRestless(7, where) !== isRestless(8, where))).toBe(true);
		let turns = all.map((where) => isRestless(7, { ...where, day: where.day + 1 }));
		expect(turns.some((turn, index) => turn !== isRestless(7, all[index]!))).toBe(true);
	});

	test("none on the first three floors", () => {
		for (let seed = 0; seed < 100; seed++)
			for (let floor of [1, 2, 3])
				expect(isRestless(seed, { day: seed, floor, room: 2 })).toBe(false);
	});

	test("the ones that stay down are searched as always", () => {
		let game = meet(5, { rises: false });

		expect(search(game)).toContain("searched");
		expect(risenIn(game)).toBeUndefined();
		expect(bodyIn(game).used).toBe(true);
	});

	test("the grave of a character who had only one life never does", () => {
		let game = meet(5, { rises: true });
		let body = bodyIn(game);
		game.room.world!.fixtures = [
			{ kind: "grave", x: body.x, y: body.y } as (typeof game.room.world & {})["fixtures"][number],
		];
		run(game, 0.05);
		search(game);
		run(game, 2);

		expect(game.room.foes).toEqual([]);
	});

	test("the glow that gathers what falls goes by without waking one", () => {
		let game = meet(5, { rises: true });
		let { x, y } = bodyIn(game);
		game.room.crystals.push({ x: x + 2, y, size: 0, time: 1 });
		run(game, 4);

		expect(game.room.crystals).toEqual([]);
		expect(risenIn(game)).toBeUndefined();
		expect(bodyIn(game).used).not.toBe(true);
	});
});

describe("a body that gets up", () => {
	test("takes a second to stand, when nothing touches it, and then attacks", () => {
		let game = meet(5, { rises: true });
		let events = search(game);
		let foe = risenIn(game)!;
		expect(events).toContain("risen");
		expect(events).not.toContain("searched");
		expect(lootIn(game)).toEqual([]);

		let { life } = foe;
		run(game, RISEN.rise - 0.1);
		game.strikeFoe(foe, { power: 1e9, direction: { x: 0, y: 1 } });
		expect(foe).toMatchObject({ life, action: { kind: "act", move: "rise" } });
		run(game, 0.2);
		expect(foe.action.kind).not.toBe("act");
		expect(run(game, 12)).toEqual(expect.arrayContaining(["swing"]));
	});

	test("leaves what searching it would have given and nothing else, and only then is it empty", () => {
		let game = meet(5, { rises: true });
		let { made } = game.progress;
		search(game);
		let item = risenIn(game)!.risen!.item;
		expect(game.progress.made).toBe(made + 1);
		expect(bodyIn(game).used).not.toBe(true);
		expect(game.progress.opened).toEqual([]);

		run(game, 1.1);
		beat(game);
		expect(lootIn(game)).toEqual([item]);
		expect(game.room.crystals).toEqual([]);
		expect(game.progress.made).toBe(made + 1);
		expect(bodyIn(game).used).toBe(true);
		expect(game.progress.opened).toEqual([`5/${game.current}`]);
		approach(game);
		expect(game.nearby()?.kind).not.toBe("fallen");
	});

	test("waits with what it has while the character is in another room", () => {
		let game = meet(5, { rises: true });
		search(game);
		run(game, 1.1);
		let foe = risenIn(game)!;
		let { current } = game;
		game.current = 0;
		run(game, 2);
		game.current = current;
		expect(risenIn(game)).toBe(foe);
		approach(game);
		expect(search(game)).not.toContain("risen");
		beat(game);

		expect(lootIn(game)).toEqual([foe.risen!.item]);
	});

	test("is still up in a game saved in the middle, with the same on it, and leaves it once", async () => {
		let game = meet(5, { rises: true });
		search(game);
		let { item } = risenIn(game)!.risen!;
		let next = await reopen(game);
		expect(risenIn(next)?.risen).toEqual(risenIn(game)!.risen);
		expect(movesOf(next, risenIn(next)!)).toEqual(movesOf(game, risenIn(game)!));
		expect(bodyIn(next).used).not.toBe(true);

		beat(next);
		let last = await reopen(next);
		expect(lootIn(last)).toEqual([item]);
		expect(risenIn(last)).toBeUndefined();
		expect(bodyIn(last).used).toBe(true);
	});

	test("a foe saved without anything on it is a foe like any other", async () => {
		let game = meet(5, { rises: false });
		game.room.foes = [createFoe(90, "fallen", { x: 160, y: 90 }, { floor: 5 })];
		let next = await reopen(game, (stored) => {
			expect(stored).not.toContain('"risen"');
			return stored;
		});

		let { foes } = next.rooms[game.current]!;
		expect(foes.map(({ risen, species }) => ({ risen, species }))).toEqual([
			{ risen: undefined, species: "fallen" },
		]);
	});
});

describe("what it fights with", () => {
	test.each(WEAPON_KINDS)("a %s, when that is what it carries", (weapon) => {
		let foe = createFoe(1, "fallen", { x: 160, y: 90 }, { floor: 12 });
		wakeWith(foe, plainWeapon(weapon, "iron", weapon), 0);
		let game = createFight([], { floor: 12 });
		game.room.foes = [foe];

		expect(movesOf(game, foe)).toEqual(movesWith(weapon));
		expect(movesOf(game, foe).every(({ windup }) => windup > 0)).toBe(true);
		expect(foe.shield).toBeNull();
		foe.action = { kind: "hunt", time: 0 };
		expect(new ScriptedPlayer(game).fight(60)).toBe(true);
	});

	test("a worn sword when it carries something else, behind its shield if it is one", () => {
		let armed = createFoe(1, "fallen", { x: 0, y: 0 }, { floor: 12 });
		let shielded = createFoe(2, "fallen", { x: 0, y: 0 }, { floor: 12 });
		wakeWith(armed, plainArmor("body", "iron", "body"), 0);
		wakeWith(shielded, plainShield("shield", "iron"), 0);

		expect(armed.moves).toEqual(movesWith("short-sword"));
		expect(armed.shield).toBeNull();
		expect(shielded.shield).not.toBeNull();
	});
});
