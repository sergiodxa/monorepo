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
import { GOODS, TITLE_IDS } from "~/app/services/game/rivals/titles";
import { GODS, SPECIES } from "~/app/services/game/types";
import { STYLE_IDS } from "~/app/services/game/world/types";
import { startGame } from "~/app/test/game";
import { undrawn } from "~/resources/art/pixel-font";

import type { Play } from "./play";

import { Tidings } from "./economy/tidings";
import { LANGUAGES, translatorFor } from "./language";
import { widthOf } from "./lettering";
import { Notices } from "./notices";
import { calledText, goodsText, metText, nemesisText, rivalPage, titleLine } from "./rivals";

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
					metText(t, rival),
					rivalPage(t, rival),
				];
				for (let text of texts) {
					expect(text).toContain("Morgrat".slice(0, text === texts[3] ? 0 : undefined));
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

test("the rescue says that a slime has become a king, and that it grew", () => {
	let notices = noticesOf();
	notices.react([event("rescued", rivalOf({ species: "slime" }))]);
	expect(notices.current!.text()).toMatch(
		/Morgrat, el limo verde que te venció, creció hasta ser un rey/,
	);

	let title = { id: "second.scourge", god: "tyr" } as const;
	let grown = { ...rivalOf({ rank: 2, species: "slime", title }), hasGrown: true as const };
	notices.react([event("rescued", grown)]);
	expect(notices.current!.text()).toContain("ahora es más grande");
});

test("the rescue tells the title it has just earned, and what else it took", () => {
	let notices = noticesOf();
	let title = { id: "second.scourge", god: "tyr" } as const;
	notices.react([event("rescued", { ...rivalOf({ rank: 2, title }), hasGrown: true })]);
	expect(notices.current!.text()).toMatch(
		/Morgrat te volvió a vencer, y ahora tiene más fuerza\. Se hace llamar el azote de Týr\. También se llevó/,
	);

	notices.react([
		event("rescued", { ...rivalOf({ rank: 2, title }), holds: nothing(), hasGrown: true }),
	]);
	expect(notices.current!.text()).not.toContain("se llevó");
});

test("meeting one says its title, and beating one leaves the notice to what was picked up", () => {
	let notices = noticesOf();
	let title = { id: "third.ruler", place: "mine" } as const;
	notices.react([event("rival-met", rivalOf({ rank: 3, title }))]);
	expect(notices.current!.text()).toContain("Morgrat, la reina de la mina, se acuerda de vos.");

	notices.clear();
	notices.react([event("rival-beaten", rivalOf())]);
	expect(notices.current).toBeNull();
	notices.react([{ kind: "looted", x: 0, y: 0, item: createGems() }]);
	expect(notices.current!.text()).toMatch(/^Encontraste/);
});

/** The widest a title may be, in units: what a phone held upright shows of the game. */
const WIDEST = 185;

describe.each(LANGUAGES)("the titles in %s", (language) => {
	let t = translatorFor(language);
	let facts = GODS.flatMap((god, index) => ({
		god,
		place: STYLE_IDS[index % STYLE_IDS.length]!,
		goods: GOODS[index % GOODS.length]!,
	}));

	test.each(TITLE_IDS)("%s is whole, short and in the game's letters for every species", (id) => {
		for (let [index, species] of SPECIES.filter(canBeRival).entries()) {
			let title = { id, ...facts[index % facts.length]! };
			let line = titleLine(t, { name: "Morgrat", floor: 88, species, title })!;
			expect(line).not.toMatch(/titles|\{|\}|undefined| {2}/);
			expect(line).toMatch(/^\p{Lu}/u);
			expect(undrawn(line)).toEqual([]);
			expect(widthOf(line), line).toBeLessThanOrEqual(WIDEST);
		}
	});

	test("the first defeat gives only a name", () => {
		expect(calledText(t, rivalOf())).toBe("Morgrat");
		expect(titleLine(t, rivalOf())).toBeNull();
	});
});

test("a title in Spanish agrees with the gender of the monster", () => {
	let t = translatorFor("es");
	let title = { id: "third.undefeated" } as const;
	expect(titleLine(t, rivalOf({ species: "spider", title }))).toBe("La Invicta");
	expect(titleLine(t, rivalOf({ species: "skeleton", title }))).toBe("El Invicto");
	let thief = { id: "second.thief", goods: "armor" } as const;
	expect(titleLine(t, rivalOf({ species: "spider", title: thief }))).toBe(
		"La ladrona de armaduras",
	);
	expect(titleLine(t, rivalOf({ species: "wolf", title: { ...thief, goods: "crystals" } }))).toBe(
		"El ladrón de cristales",
	);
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
