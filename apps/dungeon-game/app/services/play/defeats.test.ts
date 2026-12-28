/**
 * The message as a foe with a name falls: what it says and to whom it gives way, that several wait their
 * turn, and that it never covers the character nor comes back with a playthrough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test } from "vitest";

import type { Request } from "~/app/services/game/requests/state";
import type { RivalNews } from "~/app/services/game/rivals/state";
import type { GameEvent } from "~/app/services/game/types";

import { plainWeapon } from "~/app/services/game/gear";
import { startGame } from "~/app/test/game";

import type { Play } from "./play";

import { DEFEAT_TIME, Defeats, defeatWords, placeFor } from "./defeats";
import { translatorFor } from "./language";

const RIVAL: RivalNews = {
	name: "Gromak",
	species: "skeleton",
	floor: 7,
	rank: 2,
	title: { id: "second.scourge", god: "tyr" },
	holds: { crystals: 20, count: 3, items: [plainWeapon("mine", "steel", "long-sword")] },
};

const REQUEST: Request = {
	id: "request-1",
	from: "neighbor-2",
	tale: 3,
	floor: 4,
	pay: 40,
	goal: {
		kind: "foe",
		species: "spider",
		name: "Zarkix",
		title: { id: "known.plague", place: "mine" },
	},
};

/** Something that just happened. */
function event(kind: GameEvent["kind"], about: Partial<GameEvent> = {}): GameEvent {
	return { kind, x: 0, y: 0, ...about };
}

let engine = startGame(1);
let updates = 0;
let defeats: Defeats;

beforeEach(() => {
	engine = startGame(1);
	updates = 0;
	let update = () => Promise.resolve(updates++);
	let page = { engine, renderer: null, stage: { root: null, view: null }, update };
	defeats = new Defeats(page as unknown as Play);
});

/** What the message on the page says first, or null without one. */
function shown(): string | null {
	return defeats.current?.words(translatorFor("es")).fell ?? null;
}

describe("the words", () => {
	let t = translatorFor("es");

	test("of a rival are its name, its title and what came back", () => {
		let words = defeatWords(event("rival-beaten", { rival: RIVAL }))!(t);
		expect(words.fell).toBe("Derrotaste a Gromak");
		expect(words.title).toBe("El azote de Týr");
		expect(words.note).toMatch(/^Recuperaste tu .+ y parte de tus cristales$/);
		expect(words.brief).toBe("Recuperaste 2 cosas");
	});

	test("of a rival with its hands full only count, to be read in time", () => {
		let { holds } = RIVAL;
		let rival = { ...RIVAL, holds: { ...holds, items: [...holds.items, ...holds.items] } };
		expect(defeatWords(event("rival-beaten", { rival }))!(t).note).toBe("Recuperaste 3 cosas");
	});

	test("of a foe somebody asked about say who has to be told", () => {
		let words = defeatWords(event("wanted-beaten", { request: REQUEST }))!(t);
		expect(words).toEqual({
			fell: "Derrotaste a Zarkix",
			title: "La plaga de la mina",
			note: expect.stringMatching(/^Contale a \p{Lu}/u),
		});
	});

	test.each([
		["minotaur", "Derrotaste a Asterión", "El minotauro del laberinto"],
		["arachne", "Derrotaste a Aracne", "La tejedora de veneno"],
		["hydra", "Derrotaste a Lerna", "La hidra de muchas cabezas"],
		["talos", "Derrotaste a Talos", "El gigante de bronce"],
		["fenrir", "Derrotaste a Fenrir", "El lobo del largo invierno"],
	] as const)("of %s are its own name and title", (species, fell, title) => {
		let words = defeatWords(event("boss-gone", { species }))!(t);
		expect(words).toEqual({ fell, title, note: null });
	});

	test("of a veteran are its name and what the years made of it", () => {
		let veteran = {
			id: "veteran-40",
			name: "Tamrix",
			title: { id: "old.unseen" },
			species: "spider",
			floor: 40,
			traits: [],
		} as const;
		let words = defeatWords(event("veteran-beaten", { veteran }))!(t);
		expect(words).toEqual({
			fell: "Derrotaste a Tamrix",
			title: "La que nadie vio llegar",
			note: null,
		});
	});

	test("are for no other foe", () => {
		expect(defeatWords(event("boss-gone", { species: "forerunner" }))).toBeNull();
		expect(defeatWords(event("fell", { species: "skeleton" }))).toBeNull();
	});
});

describe("the message", () => {
	test("goes away on its own, and the next one waits for it", () => {
		let wanted = event("wanted-beaten", { request: REQUEST });
		defeats.react([event("rival-beaten", { rival: RIVAL }), wanted]);
		defeats.pass(0.1);
		expect(shown()).toBe("Derrotaste a Gromak");
		defeats.pass(DEFEAT_TIME.stays - 0.1);
		expect(defeats.isLeaving).toBe(true);
		expect(shown()).toBe("Derrotaste a Gromak");
		defeats.pass(0.2);
		expect(shown()).toBe("Derrotaste a Zarkix");
		defeats.pass(DEFEAT_TIME.stays);
		expect(shown()).toBeNull();
	});

	test("renders the page only when it changes", () => {
		defeats.pass(1);
		expect(updates).toBe(0);
		defeats.react([event("rival-beaten", { rival: RIVAL })]);
		for (let time = 0; time < 5; time += 1 / 60) defeats.pass(1 / 60);
		expect(updates).toBe(3);
	});

	test("waits while somebody talks", () => {
		engine.speech = { person: "neighbor-1", line: 0 };
		defeats.react([event("rival-beaten", { rival: RIVAL })]);
		defeats.pass(9);
		expect(shown()).toBeNull();
		engine.speech = null;
		defeats.pass(0.1);
		expect(shown()).toBe("Derrotaste a Gromak");
	});

	test("is forgotten as another playthrough opens", () => {
		let fell = event("rival-beaten", { rival: RIVAL });
		defeats.react([fell, fell]);
		defeats.pass(0.1);
		defeats.clear();
		defeats.pass(0.1);
		expect(shown()).toBeNull();
	});
});

describe("its place", () => {
	let tops = [50, 300];

	test("is the high one, unless the character is there", () => {
		let height = 60;
		expect(placeFor(tops, { before: null, height, hero: null })).toBe(50);
		expect(placeFor(tops, { before: null, height, hero: { top: 200, bottom: 250 } })).toBe(50);
		expect(placeFor(tops, { before: 50, height, hero: { top: 90, bottom: 140 } })).toBe(300);
	});

	test("stays while it can, and is none while the character is in the way of both", () => {
		let height = 60;
		expect(placeFor(tops, { before: 300, height, hero: { top: 200, bottom: 250 } })).toBe(300);
		expect(placeFor(tops, { before: 50, height, hero: { top: 100, bottom: 310 } })).toBeNull();
	});
});
