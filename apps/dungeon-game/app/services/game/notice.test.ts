/**
 * The sign of a foe that has noticed the character: when it starts, by sight, noise, warning or a hit,
 * how long it lasts, that a room is heard waking once, and what a hit before it is worth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { goDown, readyProgress } from "../../test/game";

import type { Controls, Facing, Foe, GameEvent, GodId, Vector } from "./types";

import { FIXED_STEP, NOTICE_TIME } from "./balance";
import { Game, NO_CONTROLS } from "./engine";
import { createFoe } from "./floor";

/** Where a foe waits, and the way it looks. */
type Post = Vector & { facing: Facing; strong?: boolean };

/** A room of floor 1 with the character in its middle and a skeleton asleep at each post. */
function room(posts: Post[], god: GodId | null = null): { foes: Foe[]; game: Game } {
	let game = new Game(3, { ...readyProgress(), god });
	goDown(game);
	let foes = posts.map(({ facing, strong, x, y }, id) =>
		Object.assign(createFoe(id + 1, "skeleton", { x, y }, { strong }), { facing }),
	);
	game.room.foes = foes;
	Object.assign(game.hero, { x: 160, y: 120, facing: "up" });
	game.takeEvents();
	return { foes, game };
}

/** Runs the game for some seconds with the same buttons held, and answers what happened. */
function hold(game: Game, controls: Partial<Controls>, seconds: number): GameEvent["kind"][] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step({ ...NO_CONTROLS, ...controls });
	return game.takeEvents().map((event) => event.kind);
}

/** How many times a room was heard waking. */
function heard(events: GameEvent["kind"][]): number {
	return events.filter((kind) => kind === "noticed").length;
}

const UP = { x: 0, y: -1 };

test("one that sees the character warns the rest: each shows its sign, heard once", () => {
	let { foes, game } = room([
		{ x: 160, y: 70, facing: "down" },
		{ x: 270, y: 150, facing: "right" },
	]);
	expect(foes.map(({ noticed }) => noticed)).toEqual([0, 0]);

	expect(heard(hold(game, {}, 0.01))).toBe(1);
	expect(foes.map(({ noticed }) => noticed)).toEqual([NOTICE_TIME, NOTICE_TIME]);
});

test("the sign runs out and stays away while the foe is awake", () => {
	let { foes, game } = room([{ x: 160, y: 60, facing: "down" }]);
	hold(game, {}, 0.01);
	hold(game, {}, NOTICE_TIME / 2);
	expect(foes[0]!.noticed).toBeGreaterThan(0);
	hold(game, {}, NOTICE_TIME);
	expect(foes[0]!.noticed).toBe(0);

	game.alert();
	expect(heard(hold(game, {}, 1))).toBe(0);
	expect(foes[0]!.noticed).toBe(0);
});

test("noise wakes one that looks away, and a quiet character does not", () => {
	let post: Post = { x: 160, y: 60, facing: "up" };
	expect(heard(hold(room([post]).game, {}, 1))).toBe(0);

	let { foes, game } = room([post]);
	expect(heard(hold(game, { right: true }, 0.1))).toBe(1);
	expect(foes[0]!.noticed).toBeGreaterThan(0);
});

test("one caught by surprise shows its sign when it turns, and the room is heard then", () => {
	let { foes, game } = room([{ x: 160, y: 80, facing: "up", strong: true }]);
	game.strikeFoe(foes[0]!, { power: 0.1, direction: UP });
	expect(heard(hold(game, {}, 0.2))).toBe(0);
	expect(foes[0]).toMatchObject({ noticed: 0, facing: "up" });

	expect(heard(hold(game, {}, 0.3))).toBe(1);
	expect(foes[0]!.facing).toBe("down");
	expect(foes[0]!.noticed).toBeGreaterThan(0);
	expect(heard(hold(game, {}, 2))).toBe(0);
	expect(foes[0]!.noticed).toBe(0);
});

test("a foe that falls before it turns never notices anyone", () => {
	let { foes, game } = room([{ x: 160, y: 100, facing: "up" }]);
	game.strikeFoe(foes[0]!, { power: 9, direction: UP });
	let events = hold(game, {}, 1);

	expect(events).toContain("fell");
	expect(heard(events)).toBe(0);
});

test("a hit on one warns the others at once, and its own sign adds no sound", () => {
	let { foes, game } = room([
		{ x: 160, y: 80, facing: "up", strong: true },
		{ x: 270, y: 150, facing: "right" },
	]);
	game.strikeFoe(foes[0]!, { power: 0.1, direction: UP });
	expect(foes.map(({ noticed }) => noticed)).toEqual([0, NOTICE_TIME]);

	expect(heard(hold(game, {}, 0.6))).toBe(1);
	expect(foes[0]!.noticed).toBeGreaterThan(0);
});

test("the stronger hit of Neith is only for a foe that shows no sign yet", () => {
	let post: Post = { x: 160, y: 70, facing: "up", strong: true };
	let asleep = room([post], "neith");
	asleep.game.strikeFoe(asleep.foes[0]!, { power: 1, direction: UP });

	let awake = room([{ ...post, facing: "down" }], "neith");
	hold(awake.game, {}, 0.01);
	expect(awake.foes[0]!.noticed).toBeGreaterThan(0);
	awake.foes[0]!.armor.condition = 0;
	awake.game.strikeFoe(awake.foes[0]!, { power: 1, direction: UP });

	expect(asleep.foes[0]!.life).toBeLessThan(1);
	expect(awake.foes[0]!.life).toBe(1);
});
