/**
 * What the button offers before the church's far altar: its potions to whoever needs them, and a look at
 * it to anybody else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { Game } from "~/app/services/game/engine";
import { readyProgress } from "~/app/test/game";

import { translatorFor } from "./language";
import { promptText } from "./prompts";

test("the far altar offers its potions only to whoever has none and cannot pay", () => {
	let game = new Game(3, { ...readyProgress(), god: "tyr" }, { from: "church" });
	game.people = [];
	let altar = game.room.fixtures.find(({ kind }) => kind === "high-altar")!;
	Object.assign(game.hero, { x: altar.x, y: altar.y + 12 });
	let t = translatorFor("es");
	expect(promptText(t, game)).toBe("Mirar el altar");

	game.progress.belt.potions = 0;
	game.progress.coins = 0;
	expect(promptText(t, game)).toBe("Agarrar las pociones");
});
