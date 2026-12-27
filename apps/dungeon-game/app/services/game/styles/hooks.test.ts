/**
 * What a style can do beyond its rails and its groups, played with rules given only for the test: change how a
 * place is walked, feel what passes over it, and give a monster something no other one does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, expect, test, vi } from "vitest";

import type { Hit } from "../combat";
import type { Game } from "../engine";
import type { RoomWorld } from "../world/types";

import { createFight, firstFoe, run, wound } from "../../../test/foes";

import type { StyleCraft } from "./craft";

import { MARSH_CRAFT } from "./marsh/craft";
import { MARSH } from "./marsh/style";

/** What the marsh does during these tests, on top of what it does in the game. */
const touch = vi.fn<NonNullable<StyleCraft["touch"]>>();
const step = vi.fn<() => boolean>(() => true);
const take = vi.fn<(game: Game, foe: unknown, hit: Hit) => Hit | null>(() => null);
const fall = vi.fn<() => void>();
const guard = vi.fn<NonNullable<StyleCraft["guard"]>>((_game, _foe, hit) => hit);

Object.assign(MARSH_CRAFT, { touch, guard, monsters: { muki: { step, take, fall } } });

afterEach(() => {
	delete MARSH.changes;
	vi.clearAllMocks();
});

/** Dresses the room of a fight as a marsh whose detail has nothing laid. */
function inMarsh(game: Game): Game {
	game.room.world = {
		style: "marsh",
		detail: { style: "marsh", laid: { things: [] }, spent: [] },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	return game;
}

/** How far the character gets by walking, or by rolling, to the left. */
function wayOf(changes: Record<string, number>, isRoll: boolean): number {
	MARSH.changes = () => changes;
	let foe = { species: "muki", at: { x: 280, y: 60 } } as const;
	let game = inMarsh(createFight([foe], { awake: true }));
	let from = game.hero.x;
	run(game, 0.3, { controls: { move: { x: -1, y: 0 }, dodge: isRoll } });
	return from - game.hero.x;
}

test("changes how fast a place is walked and how far a roll slides over it", () => {
	expect(wayOf({ speed: 0.5 }, false)).toBeCloseTo(wayOf({}, false) / 2, 0);
	expect(wayOf({ slide: 1.5 }, true)).toBeGreaterThan(wayOf({}, true) * 1.2);
	expect(wayOf({ slide: 1.5 }, false)).toBeCloseTo(wayOf({}, false), 5);
});

test("a swing is felt by the things of the detail, with where it reaches", () => {
	let game = inMarsh(createFight([]));
	run(game, 0.6, { controls: { right: true } });
	expect(touch).toHaveBeenCalled();
	let [, detail, blow] = touch.mock.lastCall!;
	expect(detail).toMatchObject({ laid: { things: [] }, spent: [] });
	let { x, y } = game.hero;
	expect(blow.isFoe).toBe(false);
	expect(blow.covers({ x, y: y - 16 })).toBe(true);
	expect(blow.covers({ x, y: y + 60 })).toBe(false);
});

test("a monster can act, take a hit and fall in its own way", () => {
	let game = createFight([{ species: "muki", at: { x: 160, y: 80 } }], { awake: true });
	run(game, 2);
	expect(step).toHaveBeenCalled();
	expect(firstFoe(game).action.kind).toBe("hunt");

	wound(game, firstFoe(game));
	expect(take).toHaveBeenCalledOnce();
	expect(game.room.foes).toHaveLength(1);
	expect(fall).not.toHaveBeenCalled();

	take.mockImplementationOnce((_game, _foe, hit) => hit);
	wound(game, firstFoe(game));
	expect(game.room.foes).toHaveLength(0);
	expect(fall).toHaveBeenCalledOnce();
});

test("a style can stop a hit on a foe of any species", () => {
	let game = createFight([{ species: "skeleton", at: { x: 160, y: 80 } }]);
	guard.mockImplementationOnce(() => null);
	wound(game, firstFoe(game));
	expect(game.room.foes).toHaveLength(1);
	wound(game, firstFoe(game));
	expect(game.room.foes).toHaveLength(0);
});

test("a burst that spares nobody lands on the foes, with its effects, and on the detail", () => {
	let foe = { species: "skeleton", at: { x: 160, y: 80 } } as const;
	let game = inMarsh(createFight([foe, { ...foe, at: { x: 260, y: 80 } }]));
	let burst = {
		x: 150,
		y: 80,
		kind: "venom" as const,
		radius: 30,
		time: 0,
		lands: 0.1,
		lasts: 0,
		power: 0.1,
		effects: { poison: 2 },
		tied: false,
		follows: false,
		by: null,
	};
	game.room.bursts = [burst as unknown as NonNullable<typeof game.room.bursts>[number]];
	run(game, 0.2);
	expect(firstFoe(game).poisoned).toBe(0);
	expect(touch).not.toHaveBeenCalled();
	game.room.bursts = [{ ...burst, foes: 1 } as unknown as (typeof game.room.bursts)[number]];
	run(game, 0.2);
	expect(game.room.foes.map(({ poisoned }) => poisoned > 0)).toEqual([true, false]);
	expect(touch).toHaveBeenCalledOnce();
});
