/**
 * What opens by itself after a prayer: the god offers a blessing whichever way the prayer went, and
 * only while the character has none for the next trip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { Game } from "~/app/services/game/engine";

import type { Play } from "../play";

import { Tidings } from "./tidings";

test.each(["prayed", "unmoved", "heard"] as const)(
	"a prayer that ends in %s offers a blessing",
	(kind) => {
		let engine = new Game(1);
		let tidings = new Tidings({ engine } as Play);
		tidings.react([{ kind, x: 0, y: 0 }]);

		expect(tidings.calls).toBe("blessing");
	},
);

test("a letter that came while the character was out opens once they are home", () => {
	let engine = new Game(1);
	let tidings = new Tidings({ engine } as Play);
	let letter = { from: "adventurer-1", day: 9, about: "rare", floor: 3, species: "bat" } as const;
	engine.progress.economy.letters = [{ ...letter, id: "letter-1", isRead: false }];
	engine.place = "town";
	tidings.react([]);
	expect(tidings.calls).toBeNull();

	engine.place = "home";
	tidings.react([]);
	expect(tidings.calls).toBe("letters");
});

test("read letters stay put away", () => {
	let engine = new Game(1);
	let tidings = new Tidings({ engine } as Play);
	let letter = { from: "adventurer-1", day: 9, about: "rare", floor: 3, species: "bat" } as const;
	engine.progress.economy.letters = [{ ...letter, id: "letter-1", isRead: true }];
	tidings.react([]);

	expect(tidings.calls).toBeNull();
});
