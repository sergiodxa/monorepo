/**
 * What the keeper of the shop says about tomorrow's books, checked against the books the shop has once
 * that day comes, so nobody waits for one that never arrives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { Game } from "~/app/services/game/engine";
import { grimoiresOn } from "~/app/services/game/grimoires";

import { translatorFor } from "./language";
import { bookWord, spellName } from "./magic-texts";

test("every other day the shop tells the most advanced grimoire of the next one", () => {
	let t = translatorFor("en");
	let game = new Game(11);
	game.progress.jobs.depth = 12;
	let told = 0;
	for (let day = 1; day <= 16; day++) {
		game.progress.day = day;
		let word = bookWord(t, game);
		if (word === null) continue;
		told += 1;
		let books = grimoiresOn(game.seed, game.progress, day + 1);
		expect(books).toHaveLength(3);
		expect(word).toContain(spellName(t, books[2]!.spell));
	}
	expect(told).toBe(8);
});
