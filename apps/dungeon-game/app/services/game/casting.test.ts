/**
 * Magic played with the buttons of the game: casting, chants cut short, what spells teach, the mana a
 * night and a camp give back, grimoires from the shop to the spell, and equipment that leaves zones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createFight, firstFoe, run } from "../../test/foes";
import { goDown, growthAt, readyProgress, startGame } from "../../test/game";
import { BEFORE_ITEMS } from "../../test/old-save";

import type { SpellId } from "./magic/spells";
import type { EffectId, FoeSpecies, Gear, GodId, Material, Progress } from "./types";

import { FOCUS, GRIMOIRES, SHOP_PAYS } from "./balance";
import { tripEarnings } from "./economy/expedition";
import { Game, NO_CONTROLS } from "./engine";
import { plainFocus, plainWeapon } from "./gear";
import { GOD_BRANCHES, isOfMagic } from "./gifts";
import { grimoireIn } from "./grimoires";
import { listPrice } from "./items";
import { DEFAULT_LOOK } from "./look";
import { openChest } from "./loot";
import { TAP } from "./magic/balance";
import { learnSpell } from "./magic/progress";
import { SPELL_ELEMENTS, SPELL_RANKS, SPELLBOOK, SPELLS } from "./magic/spells";
import { buyOffer, stockToday } from "./market";
import { readSave, SAVE_VERSION } from "./save";
import { GODS } from "./types";

/** A fight whose character knows a spell, on the first button. */
function mage(spell: SpellId, foes: ReadonlyArray<FoeSpecies> = ["skeleton"], god?: GodId): Game {
	let game = createFight(foes, { awake: true, god: god ?? null });
	game.progress.magic.slots[0] = { spell, level: 1, uses: 0 };
	let foe = firstFoe(game);
	if (foe !== undefined) Object.assign(foe, { x: 160, y: 125 });
	Object.assign(game.hero, { x: 160, y: 165, facing: "up" });
	return game;
}

/** The buttons with the first spell held. */
const CAST = { spells: [true] };

/** Taps the first spell, and lets some seconds go by. */
function tap(game: Game, seconds: number): void {
	run(game, 0.05, { controls: CAST });
	run(game, seconds);
}

/** The kinds of the spell events since the last time. */
function heard(game: Game): string[] {
	return game.takeSpellEvents().map(({ kind }) => kind);
}

/** The books the shop has on a day of a playthrough. */
function booksOf(change: Partial<Progress>) {
	let progress = { ...readyProgress(), ...change };
	return stockToday(3, progress, "shop").flatMap(({ item }) =>
		item.type === "grimoire" ? [item] : [],
	);
}

describe("a spell", () => {
	test("leaves with its button, costs mana, hurts who it reaches and teaches magic", () => {
		let game = mage("fireball");
		let foe = firstFoe(game);
		let before = foe.armor.condition + foe.life;
		tap(game, 0.5);

		expect(heard(game)).toEqual(expect.arrayContaining(["cast", "impact"]));
		expect(game.magic.mana).toBeLessThan(game.magicStats.mana);
		expect(foe.armor.condition + foe.life).toBeLessThan(before);
		expect(game.progress.pending.magic).toBeGreaterThan(0);
		expect(game.progress.magic.slots[0]!.uses).toBe(1);
		expect(game.progress.growth.record.deeds.magic).toBe(1);
	});

	test("turns the character to where it goes", () => {
		let game = mage("fireball");
		Object.assign(firstFoe(game), { x: 260, y: 165 });
		run(game, 0.1, { controls: { ...CAST, aim: { x: 1, y: 0 } } });

		expect(game.hero.facing).toBe("right");
	});

	test("with a chant is cut short by a roll, and spends nothing", () => {
		let game = mage("meteor", []);
		run(game, 0.2, { controls: CAST });
		expect(game.magic.chant).not.toBeNull();
		run(game, 0.05, { controls: { ...CAST, dodge: true } });

		expect(heard(game)).toEqual(["chanting", "cancelled"]);
		expect(game.magic.mana).toBe(game.magicStats.mana);
	});

	test("with a chant leaves at its end, even when its button is let go early", () => {
		let game = mage("meteor", []);
		tap(game, SPELLBOOK.meteor.numbers.chant + 0.1);

		expect(heard(game)).toEqual(["chanting", "cast"]);
	});

	test("of lightning reaches everyone in the same water", () => {
		let game = mage("spark", ["skeleton", "skeleton"]);
		let below = startGame(3);
		goDown(below);
		game.room.world = {
			...below.room.world!,
			harshness: 1,
			ground: game.room.tiles.map((row) => "~".repeat(row.length)),
		};
		let [near, far] = game.room.foes;
		Object.assign(far!, { x: 185, y: 125 });
		let before = far!.armor.condition;
		tap(game, 0.5);

		expect(near!.armor.condition).toBeLessThan(1);
		expect(far!.armor.condition).toBeLessThan(before);
	});

	test("stays behind in the room the character leaves", () => {
		let game = new Game(3, readyProgress());
		goDown(game);
		game.progress.magic.slots[0] = { spell: "fireball", level: 1, uses: 0 };
		tap(game, 0.05);
		expect(game.magic.field.bolts).toHaveLength(1);
		game.recall();

		expect(game.magic.field.bolts).toEqual([]);
	});

	test("that fells a foe counts for Kagutsuchi", () => {
		let game = mage("fireball", ["bat"], "kagutsuchi");
		let foe = firstFoe(game);
		foe.life = 0.01;
		foe.armor.condition = 0;
		tap(game, 0.6);

		expect(game.room.foes).toEqual([]);
		expect(game.progress.growth.record.feats.kagutsuchi).toBe(1);
	});
});

describe("holding a spell's button", () => {
	/** The buttons with the first spell held and the arrow keys or the left stick somewhere. */
	let toward = (x: number, y: number) => ({ ...CAST, move: { x, y } });

	test("aims with what moves the character, who stays in place and lets it go on release", () => {
		let game = mage("fireball", []);
		run(game, TAP + 0.05, { controls: CAST });
		let { x, y } = game.hero;
		run(game, 0.4, { controls: toward(1, 0) });

		expect(game.hero).toMatchObject({ x, y, facing: "right" });
		expect(game.magic.aimed).toMatchObject({ spell: "fireball", direction: { x: 1, y: 0 } });
		expect(game.magic.field.bolts).toEqual([]);
		game.step(NO_CONTROLS);
		expect(game.magic.field.bolts[0]!.velocity.x).toBeGreaterThan(0);
		expect(game.magic.field.bolts[0]!.velocity.y).toBeCloseTo(0);
		expect(game.magic.aimed).toBeNull();
	});

	test("walks slowly while the right stick aims", () => {
		let game = mage("fireball", []);
		let { x, y } = game.hero;
		let free = mage("fireball", []);
		run(free, 0.4, { controls: { move: { x: 1, y: 0 } } });
		run(game, 0.4, { controls: { ...toward(1, 0), aim: { x: 0, y: -1 } } });

		expect(game.hero.facing).toBe("up");
		expect(game.hero.y).toBeCloseTo(y);
		expect(game.hero.x).toBeGreaterThan(x + 2);
		expect(game.hero.x).toBeLessThan(free.hero.x);
	});

	test("a tap leaves the character walking, and goes where they walk", () => {
		let game = mage("fireball", []);
		let { x } = game.hero;
		run(game, 0.1, { controls: toward(1, 0) });
		expect(game.hero.x).toBeGreaterThan(x + 3);
		run(game, 0.05, { controls: { move: { x: 1, y: 0 } } });

		expect(game.magic.field.bolts[0]!.velocity.x).toBeGreaterThan(0);
	});

	test.each([
		["a roll", (game: Game) => run(game, 0.05, { controls: { ...CAST, dodge: true } })],
		["a wound", (game: Game) => game.strikeHero({ power: 99, direction: { x: 0, y: 1 } })],
		["a finger back on the button", (game: Game) => game.step({ ...NO_CONTROLS, cancel: true })],
		["a menu", (game: Game) => game.magic.drop()],
	])("%s cancels it for free", (_, cancel) => {
		let game = mage("fireball", []);
		run(game, 0.4, { controls: toward(1, 0) });
		cancel(game);
		run(game, 0.6);

		expect(heard(game)).toEqual([]);
		expect(game.magic.mana).toBe(game.magicStats.mana);
		expect(game.magic.status(0)!.cooling).toBe(0);
	});

	test("without mana it never aims, and says so at once", () => {
		let game = mage("fireball", []);
		game.magic.mana = 0;
		run(game, 0.4, { controls: toward(1, 0) });

		expect(heard(game)).toEqual(["no-mana"]);
		expect(game.magic.aimed).toBeNull();
		expect(game.hero.x).toBeGreaterThan(160);
	});
});

describe("the mana", () => {
	test("comes back whole with a night's sleep", () => {
		let game = startGame(3);
		game.magic.mana = 0;
		let bed = game.room.fixtures.find(({ kind }) => kind === "bed")!;
		Object.assign(game.hero, { x: bed.x, y: bed.y + 14 });
		game.step(NO_CONTROLS);
		game.step({ ...NO_CONTROLS, dodge: true });

		expect(game.takeEvents().map(({ kind }) => kind)).toContain("slept");
		expect(game.magic.mana).toBe(game.magicStats.mana);
	});

	test("comes back whole by a camp's fire", () => {
		let game = startGame(3);
		goDown(game);
		game.travelTo(3);
		game.magic.mana = 0;
		let fire = game.room.fixtures.find(({ kind }) => kind === "campfire")!;
		Object.assign(game.hero, { x: fire.x, y: fire.y + 14 });
		game.step(NO_CONTROLS);
		game.step({ ...NO_CONTROLS, dodge: true });

		expect(game.magic.mana).toBe(game.magicStats.mana);
	});
});

describe("the golem, a superior spell in saves from before ancestral ones", () => {
	/** Reads back a character who never got to floor 25 and has the golem in every place it can be in. */
	async function kept(): Promise<Game> {
		let progress = { ...readyProgress(), deepest: 13 };
		progress.attributes.magic = 60;
		progress.magic.slots[1] = { spell: "golem", level: 14, uses: 3 };
		progress.magic.chests.found = ["golem"];
		progress.bag.items.push({ type: "grimoire", id: "in-bag", spell: "golem" });
		progress.chest.items.push({ type: "grimoire", id: "at-home", spell: "golem" });
		let stored = JSON.stringify({ version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress });
		let read = await readSave(stored);
		if (!isSuccess(read)) throw read.error;
		return new Game(read.data.seed, read.data.progress);
	}

	test("stays known, with its level and practice, and so do its grimoires", async () => {
		let { bag, chest, magic } = (await kept()).progress;

		expect(magic.slots[1]).toEqual({ spell: "golem", level: 14, uses: 3 });
		expect(magic.chests.found).toEqual(["golem"]);
		expect(bag.items).toContainEqual({ type: "grimoire", id: "in-bag", spell: "golem" });
		expect(chest.items).toContainEqual({ type: "grimoire", id: "at-home", spell: "golem" });
	});

	test("is still called on the first floors", async () => {
		let game = await kept();
		goDown(game);
		let held = { spells: [false, true, false] };
		run(game, SPELLBOOK.golem.numbers.chant + 0.1, { controls: held });
		run(game, 0.05);

		expect(game.allies.map(({ kind, level }) => [kind, level])).toEqual([["golem", 14]]);
	});

	test("is learned from a grimoire that was kept, without reaching floor 25", async () => {
		let game = await kept();
		game.progress.magic.slots[1] = null;

		expect(learnSpell(game.progress.magic, "golem")).toBe("learned");
	});
});

describe("Kagutsuchi", () => {
	test("gives Fireball to a playthrough from before magic, once", () => {
		let progress = { ...readyProgress(), god: "kagutsuchi" as const };
		let game = new Game(3, progress);
		expect(progress.magic.slots[0]).toMatchObject({ spell: "fireball", level: 1 });

		game.progress.magic.slots[0] = null;
		expect(new Game(3, progress).progress.magic.slots).toEqual([null, null, null]);
	});
});

describe("grimoires", () => {
	test("are in the shop by the depth reached, the basic ones from the first day", () => {
		let ranks = SPELL_RANKS.map((rank) => GRIMOIRES.from[rank]).map((deepest) =>
			booksOf({ deepest }).map(({ spell }) => SPELLBOOK[spell].rank),
		);

		expect(ranks).toEqual([
			["basic"],
			["basic", "advanced"],
			["basic", "advanced", "superior"],
			SPELL_RANKS,
		]);
	});

	test("never teach what the character already knows or has a book about", () => {
		let magic = readyProgress().magic;
		magic.slots[0] = { spell: "spark", level: 1, uses: 0 };
		let bag = readyProgress().bag;
		bag.items.push({ type: "grimoire", id: "old", spell: "shard" });
		let spells = Array.from({ length: SPELL_ELEMENTS.length }, (_, day) =>
			booksOf({ magic, bag, day }),
		).flat();

		let basic = SPELLS.filter((spell) => SPELLBOOK[spell].rank === "basic");
		let left = basic.filter((spell) => spell !== "spark" && spell !== "shard");
		expect(new Set(spells.map(({ spell }) => spell))).toEqual(new Set(left));
	});

	test("give every branch its turn before any comes back", () => {
		for (let rank of SPELL_RANKS) {
			let spells = SPELLS.filter((spell) => SPELLBOOK[spell].rank === rank);
			let turns = Array.from({ length: SPELL_ELEMENTS.length }, (_, day) =>
				booksOf({ deepest: GRIMOIRES.from.ancestral, day }).find(
					({ spell }) => SPELLBOOK[spell].rank === rank,
				),
			).flatMap((book) => book?.spell ?? []);

			expect(new Set(turns)).toEqual(new Set(spells));
		}
	});

	test("of a rank only some branches have come back as soon as each of those had its turn", () => {
		let deepest = GRIMOIRES.from.ancestral;
		let taught = SPELLS.filter((spell) => SPELLBOOK[spell].rank === "ancestral");
		for (let first of [0, taught.length, taught.length * 7]) {
			let turns = taught.flatMap((_, day) => booksOf({ deepest, day: first + day }));
			let spells = turns.map(({ spell }) => spell).filter((spell) => taught.includes(spell));
			expect(new Set(spells)).toEqual(new Set(taught));
		}
	});

	test("of a rank with nothing left to teach give their place to the rank before it", () => {
		let progress = { ...readyProgress(), god: "hecate" as const };
		progress.bag.items = SPELLS.filter((spell) => SPELLBOOK[spell].rank === "ancestral").map(
			(spell) => ({ type: "grimoire", id: spell, spell }),
		);
		let deep = Array.from({ length: 60 }, (_, made) =>
			grimoireIn(3, { ...progress, made }, GRIMOIRES.from.ancestral),
		).filter((book) => book !== null);

		expect(deep.length).toBeGreaterThan(20);
		expect(deep.every(({ spell }) => SPELLBOOK[spell].rank === "superior")).toBe(true);
		let sold = booksOf({ ...progress, deepest: GRIMOIRES.from.ancestral });
		expect(sold.map(({ spell }) => SPELLBOOK[spell].rank)).toEqual([
			"basic",
			"advanced",
			"superior",
		]);
	});

	test("wait in some chests, of a rank their floor has opened and any branch", () => {
		let inChests = (floor: number) =>
			Array.from({ length: 4000 }, (_, made) => grimoireIn(3, { ...readyProgress(), made }, floor));
		let ranksOf = (books: ReturnType<typeof inChests>) =>
			new Set(books.flatMap((book) => (book === null ? [] : SPELLBOOK[book.spell].rank)));
		let deep = inChests(GRIMOIRES.from.ancestral);
		let found = deep.filter((book) => book !== null);

		expect(ranksOf(inChests(1))).toEqual(new Set(["basic"]));
		expect(ranksOf(deep)).toEqual(new Set(SPELL_RANKS));
		expect(found.length / deep.length).toBeCloseTo(GRIMOIRES.chest, 1);
	});

	test("teach any spell: whoever has every other book of its rank finds that one", () => {
		for (let spell of SPELLS) {
			let { rank } = SPELLBOOK[spell];
			let progress = readyProgress();
			progress.bag.items = SPELLS.filter((one) => one !== spell).map((one) => ({
				type: "grimoire",
				id: one,
				spell: one,
			}));
			let books = Array.from({ length: 200 }, (_, made) =>
				grimoireIn(3, { ...progress, made }, GRIMOIRES.from[rank]),
			);
			expect(books.find((book) => book !== null)?.spell, spell).toBe(spell);
		}
	});

	test("found in a chest lie beside the rest and are picked up like it", () => {
		let made = Array.from({ length: 400 }, (_, index) => index).find(
			(index) => grimoireIn(3, { ...readyProgress(), made: index + 1 }, 1) !== null,
		)!;
		let game = new Game(3, { ...readyProgress(), made });
		goDown(game);
		game.progress.made = made;
		game.room.foes = [];
		game.room.fixtures = [{ kind: "chest", x: 160, y: 118 }];
		Object.assign(game.hero, { x: 160, y: 128 });
		game.step(NO_CONTROLS);
		game.step({ ...NO_CONTROLS, dodge: true });

		let left = game.room.fixtures.flatMap((one) =>
			one.kind === "loot" ? (one.item?.type ?? []) : [],
		);
		expect(left).toContain("grimoire");
	});

	test("are bought, kept in the save, read and spent", async () => {
		let progress = { ...readyProgress(), coins: 1000 };
		let { item } = stockToday(3, progress, "shop").find((offer) => offer.item.type === "grimoire")!;
		expect(isSuccess(buyOffer(3, progress, "shop", item.id))).toBe(true);
		let stored = JSON.stringify({ version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress });
		let read = await readSave(stored);
		if (!isSuccess(read)) throw read.error;
		let game = new Game(3, read.data.progress);

		expect(game.read(item.id)).toBe(true);
		expect(game.isPaused).toBe(true);
		expect(game.learn()).toBe("learned");
		expect(game.isPaused).toBe(false);
		expect(game.progress.bag.items).toEqual([]);
		expect(game.progress.magic.slots[0]).not.toBeNull();
	});
});

describe("the chests of a follower", () => {
	/**
	 * Opens chests one after another with the button, on a floor, and answers the book of each. What they
	 * leave is taken away at once, sold in place of read.
	 */
	function openMany(
		god: GodId,
		{ count, floor, seed = 3 }: Record<"count" | "floor", number> & { seed?: number },
	) {
		let game = new Game(seed, { ...readyProgress(), god, growth: growthAt(floor) });
		goDown(game);
		if (floor > 1) game.travelTo(floor);
		let books = Array.from({ length: count }, (): SpellId | null => {
			game.room.foes = [];
			game.room.fixtures = [{ kind: "chest", x: 160, y: 118 }];
			game.room.crystals = [];
			Object.assign(game.hero, { x: 160, y: 128, action: { kind: "free" } });
			game.step(NO_CONTROLS);
			game.step({ ...NO_CONTROLS, dodge: true });
			let [book] = game.room.fixtures.flatMap(({ item }) =>
				item?.type === "grimoire" ? [item.spell] : [],
			);
			game.room.fixtures = [];
			game.progress.bag.items = [];
			return book ?? null;
		});
		return { books, game };
	}

	/** The chests in a row without a book, the most there were. */
	function driest(books: ReadonlyArray<SpellId | null>): number {
		let dry = 0;
		return Math.max(...books.map((book) => (dry = book === null ? dry + 1 : 0)));
	}

	/** The rank a book teaches. */
	function rankOf(spell: SpellId) {
		return SPELLBOOK[spell].rank;
	}

	test("hold more books for the gods of magic, and no more for the ones who give a spell to a fighter", () => {
		let fighters = ["tyr", "neith", "athena", "thor", "hermes", "pollux", "ogun"];
		expect(new Set(GODS.filter((god) => !isOfMagic(god)))).toEqual(new Set(fighters));
		expect(isOfMagic(null)).toBe(false);
	});

	test.each(GODS)("have about half of their books of the branch of %s", (god) => {
		let progress = { ...readyProgress(), god };
		let books = Array.from(
			{ length: 6000 },
			(_, made) => grimoireIn(3, { ...progress, made }, 12)?.spell,
		);
		let found = books.filter((book) => book !== undefined);
		let own = found.filter((spell) => SPELLBOOK[spell].element === GOD_BRANCHES[god]);

		expect(found.length).toBeGreaterThan(200);
		expect(own.length / found.length).toBeGreaterThan(0.4);
		expect(own.length / found.length).toBeLessThan(0.7);
	});

	test("hold books more often than those of anybody else, and never too long without one", () => {
		let mage = openMany("hecate", { count: 300, floor: 1 }).books;
		let fighter = openMany("tyr", { count: 300, floor: 1 }).books;
		let share = (books: typeof mage) => books.filter((book) => book !== null).length / 300;

		expect(share(fighter)).toBeLessThan(0.1);
		expect(share(mage)).toBeGreaterThan(GRIMOIRES.follower.chest);
		expect(driest(mage)).toBeLessThanOrEqual(GRIMOIRES.follower.most);
		expect(driest(fighter)).toBeGreaterThan(GRIMOIRES.follower.most);
	});

	test.each(["advanced", "superior", "ancestral"] as const)(
		"give a first %s book from the floor that opens it, before any other",
		(rank) => {
			let from = GRIMOIRES.from[rank];
			for (let seed of [1, 2, 3, 4, 5]) {
				let { books } = openMany("skadi", { count: 6, floor: from, seed });
				let first = books.find((book) => book !== null)!;
				expect(rankOf(first)).toBe(rank);
			}
		},
	);

	test("teach the magic of the god sooner, each spell of it that way once", () => {
		let seeds = Array.from({ length: 30 }, (_, seed) => seed + 1);
		let firsts = seeds.map((seed) =>
			openMany("skadi", { count: 6, floor: 5, seed }).books.find((book) => book)!,
		);
		let own = firsts.filter((spell) => spell === "blizzard").length;
		expect(own / seeds.length).toBeGreaterThan(0.35);
		expect(own).toBeLessThan(seeds.length);

		let all = openMany("skadi", { count: 400, floor: 12 }).books.filter((book) => book !== null);
		let later = all.slice(20);
		let ice = later.filter((spell) => SPELLBOOK[spell].element === "ice");
		expect(all).toEqual(expect.arrayContaining(["blizzard", "ice-prison"]));
		expect(ice.length / later.length).toBeLessThan(0.3);
	});

	test("hold the same as anybody's besides the book", () => {
		let chest = (god: GodId) =>
			Array.from({ length: 20 }, (_, made) =>
				openChest(3, { ...readyProgress(), god, made }, { level: 8 }),
			);

		expect(chest("hecate")).toEqual(chest("tyr"));
	});

	test("open the same from the same seed, also once the game is saved and opened again", async () => {
		let { books, game } = openMany("shu", { count: 12, floor: 5 });
		expect(openMany("shu", { count: 12, floor: 5 }).books).toEqual(books);

		let { progress } = game;
		let stored = JSON.stringify({ version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress });
		let read = await readSave(stored);
		if (!isSuccess(read)) throw read.error;
		let next = (one: Progress) =>
			Array.from({ length: 20 }, (_, index) =>
				grimoireIn(3, { ...one, made: one.made + index + 1 }, 5),
			);
		expect(read.data.progress.magic.chests).toEqual(progress.magic.chests);
		expect(next(read.data.progress)).toEqual(next(progress));
	});

	test("are worth little to whoever sells every book", () => {
		let { books } = openMany("hecate", { count: 400, floor: 12 });
		let sold = books.flatMap((spell) =>
			spell === null ? [] : [listPrice({ type: "grimoire", id: spell, spell }) * SHOP_PAYS.neutral],
		);
		let each = sold.reduce((sum, one) => sum + one, 0) / books.length;

		expect(each).toBeLessThan(tripEarnings(12) * 0.06);
	});
});

describe("equipment", () => {
	/** Lands a blow with a sword that has some effects. */
	function strikeWith(...effects: EffectId[]): Game {
		let game = createFight(["skeleton"], { awake: true });
		game.progress.gear.right!.properties = effects.map((effect) => ({ effect, amount: 2 }));
		game.magic.mana = 10;
		game.strikeFoe(firstFoe(game), { power: 0.1, direction: { x: 0, y: -1 } });
		return game;
	}

	test("gives mana back with each hit", () => {
		expect(strikeWith("mana").magic.mana).toBe(12);
	});

	test.each([
		[["area"], "fire"],
		[["area", "slow"], "ice"],
		[["area", "stun"], "charge"],
	] as const)("with %j leaves %s on the floor, which trains no magic", (effects, kind) => {
		let game = strikeWith(...effects);
		game.strikeFoe(firstFoe(game), { power: 0.1, direction: { x: 0, y: -1 } });
		expect(game.magic.field.zones.map((zone) => zone.kind)).toEqual([kind]);
		let foe = firstFoe(game);
		let before = foe.armor.condition;
		foe.action = { kind: "stagger", time: 0, length: 9, push: { x: 0, y: 0 } };
		game.step(NO_CONTROLS);

		expect(foe.armor.condition).toBeLessThan(before);
		expect(game.progress.magic.slots).toEqual([null, null, null]);
		run(game, 2.1);
		expect(game.magic.field.zones).toEqual([]);
	});
});

test("a real save from before magic opens, and can learn", async () => {
	let read = await readSave(BEFORE_ITEMS);
	if (!isSuccess(read)) throw read.error;
	let game = new Game(read.data.seed, read.data.progress);
	game.progress.bag.items.push({ type: "grimoire", id: "book", spell: "spark" });
	game.read("book");

	expect(game.learn()).toBe("learned");
});

describe("a scepter", () => {
	/** What the magic is capable of with something in the hands. */
	let statsWith = (hands: Partial<Gear>) => {
		let game = mage("fireball", []);
		Object.assign(game.progress.gear, { right: null, left: null }, hands);
		return game.magicStats;
	};
	let rod = (material: Material = "wood") => plainWeapon("rod", material, "scepter");

	test.each(["wood", "steel", "orichalcum"] as const)(
		"and a book of %s are worth the staff of their material, rarity and floor",
		(material) => {
			let floor = { level: 20, rarity: "epic" } as const;
			let staff = statsWith({ right: { ...plainWeapon("staff", material, "staff"), ...floor } });
			let pair = statsWith({
				right: { ...rod(material), ...floor },
				left: { ...plainFocus("book", material, "book"), ...floor },
			});
			expect(pair.power).toBeCloseTo(staff.power, 9);
			expect({ ...pair, power: 0 }).toEqual({ ...staff, power: 0 });
			expect(FOCUS.kinds.scepter.mana + FOCUS.kinds.book.mana).toBe(FOCUS.kinds.staff.mana);
		},
	);

	test("gives as much from either hand, and a second one adds nothing", () => {
		let one = statsWith({ right: rod() });
		expect(statsWith({ left: rod() })).toEqual(one);
		expect(statsWith({ right: rod(), left: { ...rod(), id: "other" } })).toEqual(one);
	});

	test("with an orb brings mana back faster, with less power than with a book", () => {
		let book = statsWith({ right: rod(), left: plainFocus("o", "wood", "book") });
		let orb = statsWith({ right: rod(), left: plainFocus("o", "wood", "orb") });
		expect(orb.recovery).toBeGreaterThan(book.recovery);
		expect(orb.power).toBeLessThan(book.power);
	});

	test("with a skull makes darkness and allies stronger, and only those", () => {
		let bare = statsWith({});
		let skull = statsWith({ right: rod(), left: plainFocus("o", "wood", "skull") });
		let book = statsWith({ right: rod(), left: plainFocus("o", "wood", "book") });
		expect(bare).toMatchObject({ darkness: 1, allies: { life: 1, power: 1 } });
		expect(skull.power).toBeLessThan(book.power);
		expect(skull.power * skull.darkness).toBeGreaterThan(book.power * book.darkness);
		expect(skull.allies.life).toBeGreaterThan(1);
		expect(skull.allies.power).toBeGreaterThan(1);
	});

	test("the object beside it wears with each spell, and breaks at the end", () => {
		let game = mage("fireball", []);
		let book = plainFocus("book", "wood", "book");
		Object.assign(game.progress.gear, { right: rod(), left: book });
		tap(game, 0.5);
		expect(book.condition).toBeCloseTo(1 - FOCUS.wear, 9);
		book.condition = FOCUS.wear / 2;
		game.magic.restore(Infinity);
		run(game, 5);
		tap(game, 0.5);
		expect(game.progress.gear.left).toBeNull();
	});

	test("the button of the hand with an object strikes nobody and raises nothing", () => {
		let game = mage("fireball");
		Object.assign(game.progress.gear, { right: rod(), left: plainFocus("o", "wood", "orb") });
		run(game, 0.2, { controls: { left: true } });
		expect([game.hero.action.kind, game.hero.guard]).toEqual(["free", null]);
	});
});

describe("a staff", () => {
	test("makes every spell stronger, more the better its material", () => {
		let game = mage("fireball", []);
		let bare = game.magicStats.power;
		let powers = (["wood", "steel", "orichalcum"] as const).map((material) => {
			Object.assign(game.progress.gear, {
				right: plainWeapon("staff", material, "staff"),
				left: null,
			});
			return game.magicStats.power / bare;
		});
		expect(powers[0]).toBeGreaterThan(1);
		expect(powers).toEqual([...powers].sort((one, other) => one - other));
	});

	test("gives mana back with each hit", () => {
		let game = mage("fireball");
		Object.assign(game.progress.gear, { right: plainWeapon("staff", "wood", "staff"), left: null });
		Object.assign(firstFoe(game), { x: 160, y: 148 });
		game.magic.mana = 0;
		let before = firstFoe(game).armor.condition + firstFoe(game).life;
		run(game, 0.05, { controls: { right: true } });
		run(game, 0.25);
		expect(firstFoe(game).armor.condition + firstFoe(game).life).toBeLessThan(before);
		expect(game.magic.mana).toBeGreaterThan(game.magicStats.recovery * 0.3 + 1);
	});
});
