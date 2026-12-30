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

import { LETTERS_KEPT } from "~/app/services/game/economy/balance";
import { startGame } from "~/app/test/game";

import type { Play } from "../play";

import { translatorFor } from "../language";

import { Tidings } from "./tidings";

test.each(["prayed", "unmoved", "heard"] as const)(
	"a prayer at home that ends in %s offers a blessing, and one in a city does not",
	(kind) => {
		let engine = startGame(1);
		engine.place = "home";
		let tidings = new Tidings({ engine } as Play);
		tidings.react([{ kind, x: 0, y: 0 }]);

		expect(tidings.calls).toBe("blessing");

		let below = new Tidings({ engine } as Play);
		engine.place = "floor";
		below.react([{ kind, x: 0, y: 0 }]);
		expect(below.calls).toBeNull();
	},
);

test("letters never open by themselves, and wait to be read until they are put away", () => {
	let engine = startGame(1);
	let tidings = new Tidings({ engine, playthrough: { save: () => {} } } as unknown as Play);
	let letter = { from: "adventurer-1", day: 9, about: "rare", floor: 3, species: "bat" } as const;
	engine.progress.economy.letters = Array.from({ length: 12 }, (_, at) => ({
		...letter,
		id: `letter-${at}`,
		isRead: at > 1,
	}));
	engine.place = "home";
	tidings.react([{ kind: "slept", x: 0, y: 0 }]);
	expect(tidings.calls).toBeNull();
	expect(tidings.letters).toHaveLength(LETTERS_KEPT);
	expect(tidings.unread).toBe(2);

	tidings.putAway();
	expect(tidings.unread).toBe(0);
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

describe("an adventurer who knows of a kind that keeps away", () => {
	/** What the first adventurer says in their first and last lines of a kind that was hunted a lot. */
	function heard(species: "wolf" | "bat") {
		let engine = startGame(1);
		engine.progress.day = 11;
		engine.progress.economy.wild.scarce = [{ species, until: 12, isKnown: false }];
		let tidings = new Tidings({ engine, t: translatorFor("en") } as unknown as Play);
		return [0, 1, 2].map((line) => {
			let speech: Speech = { person: "adventurer-1", line };
			engine.speech = speech;
			tidings.react([{ kind: "talked", x: 0, y: 0 }]);
			return tidings.lineFor(speech);
		});
	}

	test("tells of it first, with what it ate, and again in the last line", () => {
		let [first, second, third] = heard("wolf");
		expect(first).toMatch(/wolves.*goblins/);
		expect(second).toBeNull();
		expect(third).toBe(first);
	});

	test("names no food of one that hunts nobody", () => {
		expect(heard("bat")[0]).toContain("so many bats");
	});
});
