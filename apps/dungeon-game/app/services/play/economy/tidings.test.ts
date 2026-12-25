/**
 * What opens by itself after a prayer: the god offers a blessing whichever way the prayer went, and
 * only while the character has none for the next trip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GuardSpecies } from "~/app/services/game/foes/bosses";
import type { Speech } from "~/app/services/game/types";

import { startGame } from "~/app/test/game";

import type { Play } from "../play";

import { translatorFor } from "../language";

import { Tidings } from "./tidings";

test.each(["prayed", "unmoved", "heard"] as const)(
	"a prayer that ends in %s offers a blessing",
	(kind) => {
		let engine = startGame(1);
		let tidings = new Tidings({ engine } as Play);
		tidings.react([{ kind, x: 0, y: 0 }]);

		expect(tidings.calls).toBe("blessing");
	},
);

test("a letter that came while the character was out opens once they are home", () => {
	let engine = startGame(1);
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
	let engine = startGame(1);
	let tidings = new Tidings({ engine } as Play);
	let letter = { from: "adventurer-1", day: 9, about: "rare", floor: 3, species: "bat" } as const;
	engine.progress.economy.letters = [{ ...letter, id: "letter-1", isRead: true }];
	tidings.react([]);

	expect(tidings.calls).toBeNull();
});

describe("an adventurer who follows a boss", () => {
	/** What the first adventurer says in each line, once the boss of floor 14 fell on some day. */
	function linesOf(fallen: number, day: number, trophies: GuardSpecies[] = []): (string | null)[] {
		let engine = startGame(1);
		engine.progress.day = day;
		engine.progress.deepest = 14;
		engine.progress.world.bosses = [{ floor: 14, day: fallen }];
		engine.progress.world.trophies = trophies;
		let tidings = new Tidings({ engine, t: translatorFor("en") } as unknown as Play);
		return [0, 1, 2].map((line) => {
			let speech: Speech = { person: "adventurer-1", line };
			engine.speech = speech;
			tidings.react([{ kind: "talked", x: 0, y: 0 }]);
			return tidings.lineFor(speech);
		});
	}

	test("tells of it once it is back, in the second line", () => {
		let [first, second, third] = linesOf(3, 8);
		expect(second).toContain("on floor 14");
		expect(first).toBeNull();
		expect(third).toContain("Nothing bites Fenrir");
	});

	test("hints at its last blow in the third line, every other day, until the trophy is won", () => {
		expect(linesOf(3, 9)[2]).toBeNull();
		expect(linesOf(3, 8, ["fenrir"])[2]).toBeNull();
	});

	test("has only their own lines while it is away", () => {
		expect(linesOf(3, 7)).toEqual([null, null, null]);
	});
});
