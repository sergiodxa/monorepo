/**
 * What the player chooses in the bookcase of the cheats: the branch, the book, and the level its spell is
 * learned at.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test, vi } from "vitest";

import type { Game } from "~/app/services/game/engine";

import { SPELL_LEVEL } from "~/app/services/game/cheats/balance";
import { readyProgress, startGame } from "~/app/test/game";

import type { Play } from "./play";

import { CheatDesk } from "./cheat-desk";
import { CHEAT_WINDOWS } from "./cheat-ids";

let engine: Game;
let desk: CheatDesk;
let show = vi.fn();

beforeEach(() => {
	show.mockClear();
	vi.stubGlobal("document", { querySelector: () => null, querySelectorAll: () => [] });
	engine = startGame(7, readyProgress());
	desk = new CheatDesk({ engine, screens: { show }, update: async () => {} } as unknown as Play);
	desk.shelf.open();
});

describe("the spells", () => {
	test("a book opens at the level the character knows its spell at, or at the first", async () => {
		let { shelf } = desk;
		engine.cheat({ kind: "spell", spell: "storm", slot: 1, level: 12 });
		await shelf.take("storm");
		expect(shelf).toMatchObject({ spell: "storm", level: 12 });
		await shelf.take("shard");
		expect(shelf).toMatchObject({ spell: "shard", level: 1 });
		expect(show).toHaveBeenCalledWith(CHEAT_WINDOWS.spell);
	});

	test("the level stays between the first and the last", () => {
		let { shelf } = desk;
		shelf.moveLevel(-5);
		expect(shelf.level).toBe(1);
		for (let step = 0; step < 20; step++) shelf.moveLevel(5);
		expect(shelf.level).toBe(SPELL_LEVEL);
	});

	test("the pointer shows the books of a branch, and stepping out goes back to the shelves", async () => {
		let { shelves } = desk.shelf;
		shelves.follow("cheat-branch:ice");
		expect(shelves).toMatchObject({ branch: "ice", spell: null });
		expect(shelves.stepOut()).toBe(false);
		await shelves.enter("ice");
		expect(shelves.spell).not.toBeNull();
		expect(shelves.stepOut()).toBe(true);
		expect(shelves.spell).toBeNull();
	});
});
