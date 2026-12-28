/**
 * What the page says of money: the debt for rescues in full, the last warning before the bank takes a
 * piece back, where a letter waits, and enough time on the page to read it all.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test } from "vitest";

import type { DayNews } from "~/app/services/game/economy/day";
import type { Game } from "~/app/services/game/engine";
import type { GameEvent } from "~/app/services/game/types";

import { startGame } from "~/app/test/game";

import type { Play } from "../play";

import { translatorFor } from "../language";
import { Notices } from "../notices";

import { noticeText } from "./news";

let engine: Game;
let notices: Notices;

/** The playthrough's events, where the character is. */
function events(...list: Array<Omit<GameEvent, "x" | "y">>): GameEvent[] {
	return list.map((event) => ({ x: 160, y: 100, ...event }));
}

/** What the notice on the page says. */
function shown(): string {
	return notices.current?.text() ?? "";
}

beforeEach(() => {
	engine = startGame(3);
	let page = { engine, t: translatorFor("en"), update: () => Promise.resolve() };
	notices = new Notices(page as Partial<Play> as Play);
	notices.follow(engine);
});

describe("a rescue", () => {
	test("tells all that is owed, with what was owed before", () => {
		engine.progress.economy.guildDebt = 76;
		notices.react(events({ kind: "rescued", bill: { coins: 0, owed: 38 } }));

		expect(shown()).toContain("You owe the Guild 76 coins");
		expect(shown()).not.toContain("savings");
	});

	test("paid whole from the savings owes nothing", () => {
		notices.react(events({ kind: "rescued", bill: { coins: 38, owed: 0 } }));

		expect(shown()).toContain("38 coins from your savings");
		expect(shown()).not.toContain("owe");
	});
});

describe("a missed payment", () => {
	let t = translatorFor("en");
	let missed = { kind: "missed", coins: 90 } as const;

	test.each([
		{ ...missed, loan: "equipment", missed: 1 },
		{ ...missed, loan: "home", missed: 2 },
	] satisfies DayNews[])("sends to the bank for the $loan", (news) => {
		expect(noticeText(t, news)).toContain("You are 90 coins late: pay them at the bank.");
	});

	test("warns before the one that loses the piece", () => {
		let news = { ...missed, loan: "equipment", missed: 2 } as const;
		expect(noticeText(t, news)).toContain("if you miss one more payment, it takes your piece back");
	});
});

test("a letter is told of at home as anywhere else, and says where to read it", () => {
	let letter = { id: "letter-1", from: "adventurer-3", day: 9, isRead: false } as const;
	let about = { about: "rare", floor: 3, species: "bat" } as const;
	let mail = events({
		kind: "morning",
		morning: { kind: "letter", letter: { ...letter, ...about } },
	});
	for (let place of ["home", "town"] as const) {
		engine.place = place;
		notices.react(mail);
		expect(shown()).toContain("You have a new letter in the pause.");
	}
});

test("a long notice stays for longer than a short one", () => {
	notices.say(() => "Floor 2");
	notices.pass(6);
	expect(notices.current).toBeNull();

	notices.say(() => "A very long notice. ".repeat(12));
	notices.pass(6);
	expect(notices.current).not.toBeNull();
	notices.pass(10);
	expect(notices.current).toBeNull();
});
