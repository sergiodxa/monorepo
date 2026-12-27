/**
 * The library keeps one grimoire of each spell out of harm's way, teaches from there as the bag does, and
 * remembers every spell the character got and where the first one came from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { goDown, readyProgress } from "../../test/game";
import { BEFORE_LIBRARY } from "../../test/old-save";

import type { SpellId } from "./magic/spells";
import type { Fixture, GrimoireItem, Progress } from "./types";

import { GRIMOIRES, LIBRARY } from "./balance";
import { giveGift } from "./beginning";
import { Game, NO_CONTROLS } from "./engine";
import { GIFTS } from "./gifts";
import { grimoireIn, grimoiresOn } from "./grimoires";
import { capacityOf } from "./inventory";
import { createPart } from "./items";
import {
	fullnessOf,
	isBranchComplete,
	newLibrary,
	noteSpell,
	placeOf,
	shelve,
	shelveAll,
	shelvedBook,
	takeBook,
} from "./library";
import { knownSpell } from "./magic/progress";
import { SPELLBOOK, SPELLS } from "./magic/spells";
import { buyOffer, stockToday } from "./market";
import { fall, unlock } from "./pack";
import { readSave } from "./save";

/** A grimoire of a spell. */
function book(spell: SpellId, id = `book-${spell}`): GrimoireItem {
	return { type: "grimoire", id, spell };
}

/** A playthrough with grimoires in the bag. */
function carrying(...books: GrimoireItem[]): Progress {
	let progress = readyProgress();
	progress.bag.items = books;
	return progress;
}

/** A game at home with grimoires in the bookcase. */
function keeping(...spells: SpellId[]): Game {
	let progress = readyProgress();
	progress.library.books = spells.map((spell) => book(spell));
	return new Game(3, progress);
}

describe("putting books in", () => {
	test("takes one from the bag or from the chest, and no room from either", () => {
		let progress = carrying(book("spark"));
		progress.chest.items = [book("storm")];
		let rooms = [capacityOf(progress, "bag"), capacityOf(progress, "chest")];

		expect(isSuccess(shelve(progress, "spark"))).toBe(true);
		expect(isSuccess(shelve(progress, "storm"))).toBe(true);
		expect(progress.library.books).toEqual([book("spark"), book("storm")]);
		expect([progress.bag.items, progress.chest.items]).toEqual([[], []]);
		expect([capacityOf(progress, "bag"), capacityOf(progress, "chest")]).toEqual(rooms);
	});

	test("leaves a second one of the same spell where it was, and says so", () => {
		let progress = carrying(book("spark", "second"));
		progress.library.books = [book("spark", "first")];

		let answer = shelve(progress, "spark");
		expect(isFailure(answer) && answer.error.reason).toBe("twice");
		expect(progress.bag.items).toEqual([book("spark", "second")]);
		expect(progress.library.books).toEqual([book("spark", "first")]);
	});

	test("puts in all of them at once, and counts the ones that stay", () => {
		let progress = carrying(book("spark", "a"), book("spark", "b"), book("shard"));
		progress.bag.items.push(createPart("wing", 2));
		progress.chest.items = [book("storm")];

		expect(shelveAll(progress)).toEqual({ stored: 3, stayed: 1 });
		expect(progress.bag.items).toEqual([book("spark", "b"), createPart("wing", 2)]);
		expect(progress.chest.items).toEqual([]);
	});

	test("has a place for the grimoire of every spell", () => {
		let progress = readyProgress();
		progress.chest.items = SPELLS.map((spell) => book(spell));
		expect(shelveAll(progress)).toEqual({ stored: SPELLS.length, stayed: 0 });
		expect(fullnessOf(progress.library)).toBe(LIBRARY.steps.length);
	});
});

describe("taking books out", () => {
	test("a book goes back to the bag, and stays with no room in it", () => {
		let { progress } = keeping("spark", "storm");
		expect(isSuccess(takeBook(progress, "spark"))).toBe(true);
		expect(progress.bag.items).toEqual([book("spark")]);
		expect(progress.library.books).toEqual([book("storm")]);

		while (progress.bag.items.length < capacityOf(progress, "bag")) {
			progress.bag.items.push(book("shard", `more-${progress.bag.items.length}`));
		}
		let answer = takeBook(progress, "storm");
		expect(isFailure(answer) && answer.error.reason).toBe("full");
		expect(progress.library.books).toEqual([book("storm")]);
	});

	test("reading one there teaches its spell and spends it", () => {
		let game = keeping("spark", "storm");
		game.progress.bag.items = [book("spark", "carried")];
		expect(game.readShelved("spark")).toBe(true);
		expect(game.isPaused).toBe(true);
		expect(game.learn()).toBe("learned");

		expect(knownSpell(game.progress.magic, "spark")).not.toBeNull();
		expect(game.progress.library.books).toEqual([book("storm")]);
		expect(game.progress.bag.items).toEqual([book("spark", "carried")]);
	});

	test("backing out, or knowing the spell, keeps the book", () => {
		let game = keeping("spark");
		game.readShelved("spark");
		game.closeReading();
		expect(shelvedBook(game.progress.library, "spark")).not.toBeNull();

		game.progress.magic.slots[0] = { spell: "spark", level: 5, uses: 1 };
		game.readShelved("spark");
		expect(game.learn()).toBe("known");
		expect(game.forget(0)).toBe("known");
		expect(shelvedBook(game.progress.library, "spark")).not.toBeNull();
		expect(game.readShelved("storm")).toBe(false);
	});

	test("with three spells known, the one forgotten makes room and the book is spent", () => {
		let game = keeping("meteor");
		game.progress.magic.slots = (["fireball", "spark", "shard"] as const).map((spell) => ({
			spell,
			level: 2,
			uses: 0,
		}));
		game.readShelved("meteor");
		expect(game.learn()).toBe("full");
		expect(shelvedBook(game.progress.library, "meteor")).not.toBeNull();
		expect(game.forget(1)).toBe("learned");
		expect(game.progress.library.books).toEqual([]);
	});
});

test("a fall takes nothing from the library", () => {
	let game = keeping("spark", "storm");
	game.progress.bag.items = [book("shard")];
	goDown(game);
	let { library } = structuredClone(game.progress);
	fall(game);
	expect(game.progress.bag.items).toEqual([]);
	expect(game.progress.library).toEqual(library);
});

describe("a shelved book counts as owned", () => {
	/** A reader who only lacks two basic spells. */
	function lacking(...missing: SpellId[]): Progress {
		let progress = readyProgress();
		progress.deepest = 0;
		progress.jobs.depth = 0;
		progress.library.books = SPELLS.filter(
			(spell) => SPELLBOOK[spell].rank === "basic" && !missing.includes(spell),
		).map((spell) => book(spell));
		return progress;
	}

	test("neither the shop nor the chests offer it again", () => {
		let progress = lacking("spark", "shard");
		let sold = new Set<SpellId>();
		let found = new Set<SpellId>();
		for (let day = 1; day <= 60; day++) {
			for (let { spell } of grimoiresOn(9, progress, day)) sold.add(spell);
		}
		for (let made = 0; made < 1500; made++) {
			let inside = grimoireIn(9, { ...progress, made }, 1);
			if (inside !== null) found.add(inside.spell);
		}
		expect([...sold].sort()).toEqual(["shard", "spark"]);
		expect([...found].sort()).toEqual(["shard", "spark"]);
	});

	test("with every book of its ranks kept, there is nothing left to offer", () => {
		expect(grimoiresOn(9, lacking(), 4)).toEqual([]);
	});

	test("what was ever got changes no luck by itself", () => {
		let progress = readyProgress();
		progress.deepest = progress.jobs.depth = GRIMOIRES.from.ancestral;
		let noted = structuredClone(progress);
		for (let spell of SPELLS) noteSpell(noted.library, spell, { kind: "shop" });
		for (let day = 1; day <= 40; day++) {
			expect(grimoiresOn(5, noted, day)).toEqual(grimoiresOn(5, progress, day));
			let [one, other] = [noted, progress].map((by) => grimoireIn(5, { ...by, made: day }, 25));
			expect(one).toEqual(other);
		}
	});
});

describe("where the first one came from", () => {
	test("a chest, with its floor", () => {
		let game = new Game(3, readyProgress());
		goDown(game);
		let chest: Fixture = { kind: "chest", x: 100, y: 100 };
		while (game.progress.library.got.length === 0) {
			game.progress.made++;
			unlock(game, chest);
		}
		let [first] = game.progress.library.got;
		expect(first).toEqual({
			spell: game.progress.magic.chests.found[0],
			from: { kind: "chest", floor: 1 },
		});
	});

	test("the shop, and never again once it is known", () => {
		let progress = readyProgress();
		progress.coins = 100_000;
		let offer = stockToday(3, progress, "shop").find(({ item }) => item.type === "grimoire")!;
		expect(isSuccess(buyOffer(3, progress, "shop", offer.item.id))).toBe(true);
		let { spell } = offer.item as GrimoireItem;
		noteSpell(progress.library, spell, { kind: "code" });
		expect(progress.library.got).toEqual([{ spell, from: { kind: "shop" } }]);
	});

	test("the god, whose spells come without a book", () => {
		let progress = readyProgress();
		giveGift(progress, "hecate");
		progress.god = "hecate";
		for (let spell of GIFTS.hecate.spells) {
			expect(placeOf(progress, spell)).toMatchObject({
				state: "away",
				from: { kind: "god" },
				isKnown: true,
			});
		}
	});

	test("a cheat code", () => {
		let game = keeping();
		game.cheat({ kind: "spell", spell: "meteor", slot: 0, level: 3 });
		expect(placeOf(game.progress, "meteor").from).toEqual({ kind: "code" });
	});
});

test("a spell read or sold stays in the collection, and one never got says nothing", () => {
	let progress = carrying(book("spark"));
	noteSpell(progress.library, "spark", { kind: "chest", floor: 2 });
	expect(placeOf(progress, "spark")).toMatchObject({ state: "away", carried: "bag" });
	shelve(progress, "spark");
	expect(placeOf(progress, "spark")).toMatchObject({ state: "here", carried: null });
	progress.library.books = [];
	expect(placeOf(progress, "spark")).toMatchObject({ state: "away", carried: null });
	expect(placeOf(progress, "storm")).toMatchObject({ state: "never", from: null });
});

test("a branch is complete once its four spells were got, books or not", () => {
	let library = newLibrary();
	let fire = SPELLS.filter((spell) => SPELLBOOK[spell].element === "fire");
	for (let spell of fire.slice(1)) noteSpell(library, spell, null);
	expect(isBranchComplete(library, "fire")).toBe(false);
	noteSpell(library, fire[0]!, null);
	expect(isBranchComplete(library, "fire")).toBe(true);
	expect(isBranchComplete(library, "ice")).toBe(false);
});

test("a save from before the library starts it with everything it still tells about", async () => {
	let read = await readSave(BEFORE_LIBRARY);
	if (isFailure(read)) throw read.error;
	let { library } = read.data.progress;

	expect(library.books).toEqual([]);
	let known = new Map(library.got.map(({ from, spell }) => [spell, from]));
	expect(known.size).toBe(library.got.length);
	for (let spell of ["storm", "shard", "spark", "meteor", "fireball", "mist"] as const) {
		expect(known.has(spell), spell).toBe(true);
	}
	for (let spell of GIFTS.hecate.spells) expect(known.get(spell)).toEqual({ kind: "god" });
	expect(known.get("storm")).toBeNull();

	let game = new Game(read.data.seed, read.data.progress);
	game.step(NO_CONTROLS);
	expect(shelveAll(game.progress)).toEqual({ stored: 2, stayed: 0 });
	let again = await readSave(JSON.stringify({ ...read.data, progress: game.progress }));
	expect(isSuccess(again) && again.data.progress.library).toEqual(game.progress.library);
});
