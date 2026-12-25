/**
 * What the player reads of the rivals, in both languages: who has what after a fall, at each meeting, in
 * the town and in the journal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Rank, Rival, RivalNews } from "~/app/services/game/rivals/state";
import type { GameEvent, PersonId, Speech } from "~/app/services/game/types";

import { plainWeapon } from "~/app/services/game/gear";
import { createGems } from "~/app/services/game/items";
import { nameFor } from "~/app/services/game/rivals/names";
import { canBeRival, nothing } from "~/app/services/game/rivals/state";
import { SPECIES } from "~/app/services/game/types";
import { startGame } from "~/app/test/game";
import { undrawn } from "~/resources/art/pixel-font";

import type { Play } from "./play";

import { Tidings } from "./economy/tidings";
import { LANGUAGES, translatorFor } from "./language";
import { Notices } from "./notices";
import { goodsText, nemesisText, rivalPage, rivalText } from "./rivals";

const SWORD = plainWeapon("mine", "steel", "long-sword");

/** A rival with a sword and some crystals of the character. */
function rivalOf(change: Partial<Rival> = {}): Rival {
	return {
		id: "rival-1",
		name: "Morgrat",
		species: "spider",
		floor: 7,
		room: 2,
		x: 0,
		y: 0,
		rank: 1,
		traits: [],
		holds: { crystals: 20, count: 3, items: [SWORD] },
		...change,
	};
}

/** The notices of a page, with what happens told in Spanish. */
function noticesOf(): Notices {
	let page = { engine: startGame(1), t: translatorFor("es"), update: () => Promise.resolve() };
	return new Notices(page as Partial<Play> as Play);
}

/** Something that just happened with a rival. */
function event(kind: GameEvent["kind"], rival: RivalNews): GameEvent {
	return { kind, x: 0, y: 0, rival };
}

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	test("every text about any species is whole, and its letters are the game's", () => {
		for (let species of SPECIES.filter(canBeRival)) {
			for (let rank of [1, 2, 3] as Rank[]) {
				let rival = rivalOf({ rank, species });
				let texts = [
					nemesisText(t, { ...rival, gone: { floor: 2, name: "Gor" } }),
					nemesisText(t, { ...rival, holds: nothing() }),
					rivalText(t, "met", rival),
					rivalText(t, "beaten", rival),
					rivalPage(t, rival),
				];
				for (let text of texts) {
					expect(text).toContain("Morgrat".slice(0, text === texts[4] ? 0 : undefined));
					expect(text).not.toMatch(/rivals\.|\{|\}/);
					expect(undrawn(text)).toEqual([]);
				}
			}
		}
	});

	test("the name of every species is written with the game's letters", () => {
		for (let species of SPECIES.filter(canBeRival)) {
			let names: string[] = [];
			nameFor({ pick: (all: string[]) => (names = all)[0]! } as never, species, []);
			expect(undrawn(names.join(""))).toEqual([]);
		}
	});
});

test("what it holds reads as a list", () => {
	let t = translatorFor("en");
	let { holds } = rivalOf();
	expect(goodsText(t, holds)).toMatch(/^your .+ and part of your crystals$/);
	expect(goodsText(t, { ...holds, items: [] })).toBe("part of your crystals");
});

test("the rescue says who has what, and on which floor", () => {
	let notices = noticesOf();
	notices.react([event("rescued", rivalOf())]);
	expect(notices.current!.text()).toMatch(/Morgrat, la araña que te venció, tiene tu .* piso 7\./);
});

test("beating one keeps its words in front of the gem picked up right after", () => {
	let notices = noticesOf();
	notices.react([event("rival-met", rivalOf())]);
	expect(notices.current!.text()).toContain("Morgrat se acuerda de vos.");

	notices.react([event("rival-beaten", rivalOf())]);
	notices.react([{ kind: "looted", x: 0, y: 0, item: createGems() }]);
	expect(notices.current!.text()).toMatch(/^Venciste a Morgrat\. Recuperaste .*Encontraste/);
});

describe("the town", () => {
	/** What somebody says in their first line on a day, with these rivals waiting. */
	function hear(person: PersonId, day: number, waiting: Rival[], line = 0): string | null {
		let engine = startGame(1);
		engine.progress.day = day;
		engine.progress.economy.stirrings = [];
		engine.progress.rivals = { made: waiting.length, waiting };
		let tidings = new Tidings({ engine, t: translatorFor("en") } as unknown as Play);
		let speech: Speech = { person, line };
		engine.speech = speech;
		tidings.react([{ kind: "talked", x: 0, y: 0 }]);
		return tidings.lineFor(speech);
	}

	test("talks of them: every adventurer, and one neighbor each day", () => {
		expect(hear("adventurer-2", 4, [rivalOf()])).toContain("I saw Morgrat on floor 7");
		let neighbors = ([1, 2, 3, 4, 5, 6] as const).filter(
			(number) => hear(`neighbor-${number}`, 4, [rivalOf()]) !== null,
		);
		expect(neighbors).toHaveLength(1);
		expect(hear("adventurer-2", 4, [rivalOf({ rank: 3 })])).toContain("three times");
	});

	test("says its own lines when nobody waits, and in the rest of them", () => {
		expect(hear("adventurer-2", 4, [])).toBeNull();
		expect(hear("adventurer-2", 4, [rivalOf()], 1)).toBeNull();
	});

	test("tells of another one the next day", () => {
		let two = [rivalOf(), rivalOf({ id: "rival-2", name: "Gorzo" })];
		let told = [4, 5].map((day) => hear("adventurer-1", day, two));
		expect(told[0]).not.toBe(told[1]);
	});
});
