/**
 * Reading a grimoire: the game waits, learning spends the book, and closing it keeps it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { readyProgress } from "../../../test/game";
import { Game, NO_CONTROLS } from "../engine";

import type { SpellId } from "./spells";

/** A game reading a grimoire, with some spells already known. */
function reading(spell: SpellId, known: SpellId[] = []): Game {
	let game = new Game(3, readyProgress());
	for (let [slot, name] of known.entries()) {
		game.progress.magic.slots[slot] = { spell: name, level: 4, uses: 2 };
	}
	game.reading = { id: `grimoire-${spell}`, spell };
	return game;
}

test("the game waits while the book is open, and goes on once it is closed", () => {
	let game = reading("fireball");
	let { x } = game.hero;
	let walk = { ...NO_CONTROLS, move: { x: 1, y: 0 } };
	for (let i = 0; i < 20; i++) game.step(walk);
	expect(game.hero.x).toBe(x);

	game.closeReading();
	for (let i = 0; i < 20; i++) game.step(walk);
	expect(game.hero.x).toBeGreaterThan(x);
	expect(game.learn()).toBeNull();
	expect(game.progress.magic.slots).toEqual([null, null, null]);
});

test("learns into a free slot, and keeps the book open when the spell is known", () => {
	let game = reading("fireball");
	expect(game.learn()).toBe("learned");
	expect(game.reading).toBeNull();
	expect(game.progress.magic.slots[0]).toMatchObject({ spell: "fireball", level: 1 });

	let again = reading("fireball", ["fireball"]);
	expect(again.learn()).toBe("known");
	expect(again.forget(0)).toBe("known");
	expect(again.progress.magic.slots[0]).toMatchObject({ level: 4 });
	expect(again.reading).not.toBeNull();
});

test("with three spells known, one is forgotten in its place", () => {
	let game = reading("meteor", ["fireball", "spark", "shard"]);
	expect(game.learn()).toBe("full");

	expect(game.forget(1)).toBe("learned");
	expect(game.progress.magic.slots.map((slot) => slot?.spell)).toEqual([
		"fireball",
		"meteor",
		"shard",
	]);
});
