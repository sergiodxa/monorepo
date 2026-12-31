/**
 * The counters offer what the trades do: the menu's prices are the ones charged, a refused offer
 * says why, and looking at an offer changes nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Progress } from "~/app/services/game/types";

import { CRYSTAL_PRICE, CRYSTALS_BELOW, STANDINGS } from "~/app/services/game/balance";
import { plainShield, plainWeapon } from "~/app/services/game/gear";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { makeSetPiece } from "~/app/services/game/loot";
import { WEAPON_KINDS } from "~/app/services/game/types";
import { startGame } from "~/app/test/game";
import { pieceNamed } from "~/app/test/named";
import { flatOf } from "~/resources/art/bitmap";

import type { Counter, Deal } from "./trade-offers";

import { iconFor } from "./items";
import { translatorFor } from "./language";
import { countersOf, greetingOf, keeperName, refusalOf, standingText } from "./trade-offers";

const t = translatorFor("en");

/** A grimoire, which only the shop buys. */
const BOOK = { type: "grimoire", id: "book", spell: "spark" } as const;

/** The progress of a new character, with some of it changed. */
function progressWith(change: Partial<Progress>): Progress {
	return { ...startGame(7).progress, ...change };
}

/** The counters of a building for a progress. */
function countersFor(building: "guild" | "smith" | "shop", progress: Progress): Counter[] {
	return countersOf(building, { t, seed: 7, progress, look: DEFAULT_LOOK, color: "pink" });
}

/** One offer of a building. */
function find(building: "guild" | "smith" | "shop", progress: Progress, id: string): Deal {
	return countersFor(building, progress)
		.flatMap(({ offers }) => offers)
		.find((offer) => offer.id === id)!;
}

describe.each(["guild", "smith", "shop"] as const)("the counter of the %s", (building) => {
	test("changes nothing by being looked at", () => {
		let progress = progressWith({ coins: 5000, crystals: 12 });
		let before = structuredClone(progress);

		countersFor(building, progress);

		expect(progress).toEqual(before);
	});

	test("charges the price it shows for every offer it does not refuse", () => {
		let worn = progressWith({ coins: 5000, crystals: 12 });
		worn.gear.right!.condition = 0.4;
		for (let { id, reason } of countersFor(building, worn).flatMap(({ offers }) => offers)) {
			if (reason !== null) continue;
			let progress = structuredClone(worn);
			let offer = find(building, progress, id);

			expect(isSuccess(offer.run(progress))).toBe(true);
			expect(progress.coins).toBe(5000 + (offer.earns === true ? 1 : -1) * offer.price!);
		}
	});

	test("has nothing to say about an offer it refuses but the reason", () => {
		let progress = progressWith({ coins: 0, crystals: 0 });
		for (let offer of countersFor(building, progress).flatMap(({ offers }) => offers)) {
			expect(isFailure(offer.run(structuredClone(progress)))).toBe(offer.reason !== null);
		}
	});
});

test.each(["repair:all", "repair:start-body"])(
	"%s shows and charges the rate of the place",
	(id) => {
		let progress = progressWith({ coins: 5000 });
		progress.gear.body!.condition = 0.2;
		let priceAt = (priceRate?: number) =>
			countersOf("smith", { t, seed: 7, progress, look: DEFAULT_LOOK, color: "pink", priceRate })
				.flatMap(({ offers }) => offers)
				.find((offer) => offer.id === id)!;
		let town = priceAt().price!;
		let below = priceAt(3);
		expect(below.price).toBeGreaterThan(town * 2);
		expect(below.price).toBeLessThanOrEqual(town * 3);

		expect(isSuccess(below.run(progress))).toBe(true);
		expect(progress.coins).toBe(5000 - below.price!);
		expect(progress.gear.body!.condition).toBe(1);
	},
);

test("the smith gives a used piece in the place of one that is gone, even without coins", () => {
	let progress = progressWith({ coins: 0 });
	progress.gear.left = null;
	let offer = find("smith", progress, "used:shield:left");

	expect(offer.thanks).toBe(t("trade.keepers.smith.used"));
	expect(offer).toMatchObject({ price: 0, reason: null, name: "A used shield, left hand" });
	expect(isSuccess(offer.run(progress))).toBe(true);
	expect(progress.gear.left).toMatchObject({ material: "wood" });
});

describe("what is on sale", () => {
	test("goes in the bag, after a question, and is not there any more", () => {
		let progress = progressWith({ coins: 50_000 });
		let [first] = countersFor("smith", progress).find(({ id }) => id === "stock")!.offers;

		expect(first!.ask).toBeDefined();
		expect(isSuccess(first!.run(progress))).toBe(true);
		expect(progress.bag.items.map((item) => `buy:${item.id}`)).toEqual([first!.id]);
		expect(find("smith", progress, first!.id)).toBeUndefined();
	});

	test("is told in words next to the one worn, and never with a number", () => {
		let offers = countersFor("smith", progressWith({})).find(({ id }) => id === "stock")!.offers;

		expect(offers.length).toBeGreaterThan(0);
		for (let { note } of offers) expect(note).not.toMatch(/\d/);
	});
});

describe("what the bag has to sell", () => {
	/** A character with a spare spear and a grimoire. */
	function loaded(): Progress {
		let progress = progressWith({ coins: 0 });
		progress.bag.items = [plainWeapon("spare", "steel", "spear"), BOOK];
		return progress;
	}

	test("goes to whoever trades in it", () => {
		expect(find("smith", loaded(), "sell:spare")).toMatchObject({ earns: true, reason: null });
		expect(find("smith", loaded(), "sell:book")).toBeUndefined();
		expect(find("shop", loaded(), "sell:book")).toMatchObject({ earns: true });
		expect(find("shop", loaded(), "sell:spare")).toBeUndefined();
	});

	test("keeps its mythic pieces, and the counter says why", () => {
		let progress = progressWith({ coins: 0 });
		progress.bag.items = [pieceNamed("mjolnir", "hammer"), pieceNamed("gram", "sword")];
		let offer = find("smith", progress, "sell:hammer");
		expect(offer.price).toBeNull();
		expect(offer.reason).toMatch(/only one/i);
		expect(find("smith", progress, "sell:sword")).toMatchObject({ reason: null });
	});

	test("asks before a piece is gone for good", () => {
		expect(find("smith", loaded(), "sell:spare").ask).toBeDefined();
	});
});

test("the smith mends what is worn and what the bag has damaged, piece by piece", () => {
	let progress = progressWith({ coins: 5000 });
	progress.bag.items = [
		{ ...plainWeapon("hurt", "iron", "dagger"), condition: 0.5 },
		plainWeapon("whole", "iron", "dagger"),
	];
	let ids = countersFor("smith", progress)[0]!.offers.map(({ id }) => id);

	expect(ids).toContain("repair:hurt");
	expect(ids).not.toContain("repair:whole");
	expect(ids).toContain("repair:start-body");
	find("smith", progress, "repair:hurt").run(progress);
	expect(progress.bag.items[0]).toMatchObject({ condition: 1 });
});

test("the Guild sells the next bag, until there is none larger", () => {
	let progress = progressWith({ coins: 50_000 });
	for (let size of ["good", "fine", "master"] as const) {
		expect(isSuccess(find("guild", progress, `bag:${size}`).run(progress))).toBe(true);
		expect(progress.bag.size).toBe(size);
	}
	expect(countersFor("guild", progress).find(({ id }) => id === "bag")!.offers).toEqual([]);
});

test("painting answers the look in the color tried", () => {
	let done = find("smith", progressWith({ coins: 500 }), "paint").run(progressWith({ coins: 500 }));

	expect(isSuccess(done) && done.data.paint).toBe("pink");
});

test("the smith shows the armor in the color tried before painting", () => {
	let progress = progressWith({ coins: 500 });
	let look = { ...DEFAULT_LOOK, paint: "red" } as const;
	let counters = countersOf("smith", { t, seed: 7, progress, look, color: "pink" });
	let [painting] = counters.find(({ id }) => id === "paint")!.offers;

	let pink = flatOf(iconFor(progress.gear.body!, "pink")).toImage();
	expect(flatOf(painting!.drawing!).toImage()).toEqual(pink);
});

describe("the Guild's jobs", () => {
	/** The part of the counter with the jobs. */
	function board(progress: Progress): ReadonlyArray<Deal> {
		return countersFor("guild", progress).find(({ id }) => id === "jobs")!.offers;
	}

	/** Progress with the first job of the day taken, and some of it done. */
	function working(done: "nothing" | "all"): Progress {
		let progress = progressWith({ coins: 10 });
		board(progress)[0]!.run(progress);
		if (done === "all") progress.jobs.taken!.done = 999;
		return progress;
	}

	test("asks before taking one, and promises the pay without giving it", () => {
		let progress = progressWith({ coins: 10 });
		let [first] = board(progress);

		expect(first!.reason).toBeNull();
		expect(first!.ask?.note).toContain(`${first!.pays} coins`);
		expect(isSuccess(first!.run(progress))).toBe(true);
		expect(progress).toMatchObject({ coins: 10, jobs: { taken: { pay: first!.pays, done: 0 } } });
	});

	test("shows the one taken first, and refuses the others while it lasts", () => {
		let [taken, giveUp, ...others] = board(working("nothing"));

		expect(taken).toMatchObject({ id: "hand-in", reason: "It isn't finished yet." });
		expect(taken!.progress).toMatch(/^0\/\d+$/);
		expect(giveUp).toMatchObject({ id: "give-up", reason: null });
		expect(giveUp!.ask).toBeDefined();
		expect(others).toHaveLength(2);
		for (let { reason } of others) expect(reason).toBe("You already have a job.");
	});

	test("pays the one that is done", () => {
		let progress = working("all");
		let [taken] = board(progress);

		expect(taken).toMatchObject({ reason: null, progress: "Done" });
		taken!.run(progress);

		expect(progress.coins).toBe(10 + taken!.price!);
		expect(progress.jobs.taken).toBeNull();
	});

	test("are refused with their own reason instead of the scale's", () => {
		expect(refusalOf(t, "guild", "unfinished")).toBe("It isn't finished yet.");
		expect(refusalOf(t, "guild", "nothing")).toMatch(/scale/);
	});
});

test("reputation is told in words, and by the shops only when it moves their prices", () => {
	let texts = (["guild", "smith", "shop"] as const).flatMap((building) =>
		[0, 30, 70, 100].map((reputation) => standingText(t, building, progressWith({ reputation }))),
	);

	expect(texts.join(" ")).not.toMatch(/\d/);
	expect(standingText(t, "smith", progressWith({ reputation: 30 }))).toBeNull();
	expect(standingText(t, "shop", progressWith({ reputation: 0 }))).toMatch(/^Prices up/);
	expect(standingText(t, "shop", progressWith({ reputation: 70 }))).toMatch(/^Prices down/);
});

describe("below ground", () => {
	/** What a keeper offers at a rate. */
	let offersAt = (building: "smith" | "shop", progress: Progress, priceRate: number) =>
		countersOf(building, { t, seed: 7, progress, look: DEFAULT_LOOK, color: "pink", priceRate });

	let visits = (["smith", "shop"] as const).flatMap((building) =>
		Object.entries(STANDINGS).map(([standing, reputation]) => ({ building, reputation, standing })),
	);

	test.each(visits)(
		"the $building charges more and pays the same with a $standing name",
		(visit) => {
			let { building, reputation } = visit;
			let items = [BOOK, plainShield("mine", "steel")];
			let progress = progressWith({ coins: 1_000_000, reputation });
			progress.bag.items = items;
			progress.belt = { ...progress.belt, potions: 0, stones: 0 };
			let town = offersAt(building, progress, 1).flatMap(({ offers }) => offers);
			let below = offersAt(building, progress, 1.5).flatMap(({ offers }) => offers);

			expect(below.map(({ id }) => id)).toEqual(town.map(({ id }) => id));
			expect(town.some(({ earns }) => earns === true)).toBe(true);
			for (let [index, offer] of town.entries()) {
				let other = below[index]!;
				if (offer.price === null || offer.price === 0) continue;
				if (offer.earns === true) expect(other.price).toBe(offer.price);
				else expect(Math.abs(other.price! - offer.price * 1.5)).toBeLessThanOrEqual(1);
				let after = structuredClone(progress);
				expect(isSuccess(other.run(after))).toBe(true);
				let moved = (offer.earns === true ? 1 : -1) * other.price!;
				expect(after.coins).toBe(progress.coins + moved);
			}
		},
	);

	test("the shop buys the crystals of the trip for less than the Guild, after a question", () => {
		let progress = progressWith({ coins: 10 });
		let shop = { t, seed: 7, progress, look: DEFAULT_LOOK, color: "pink", priceRate: 1.5 } as const;
		let sellOf = (pouch?: number) =>
			countersOf("shop", { ...shop, pouch })
				.flatMap(({ offers }) => offers)
				.find(({ id }) => id === "sell-pouch");

		expect(sellOf()).toBeUndefined();
		expect(sellOf(0)).toBeUndefined();
		let offer = sellOf(40)!;
		expect(offer).toMatchObject({
			earns: true,
			emptiesPouch: true,
			price: Math.floor(40 * CRYSTAL_PRICE * CRYSTALS_BELOW),
		});
		expect(offer.ask?.note).toContain(String(40 * CRYSTAL_PRICE));
		expect(isSuccess(offer.run(progress))).toBe(true);
		expect(progress.coins).toBe(10 + offer.price!);
	});

	test("the Guild of a city buys the crystals of the trip at its own price, and leaves those at home", () => {
		let progress = progressWith({ coins: 10, crystals: 7 });
		let guild = {
			t,
			seed: 7,
			progress,
			look: DEFAULT_LOOK,
			color: "pink",
			priceRate: 1.5,
		} as const;
		let offer = countersOf("guild", { ...guild, pouch: 40 })
			.flatMap(({ offers }) => offers)
			.find(({ id }) => id === "sell")!;

		expect(offer).toMatchObject({ emptiesPouch: true, price: 40 * CRYSTAL_PRICE });
		expect(isSuccess(offer.run(progress))).toBe(true);
		expect(progress).toMatchObject({ coins: 10 + 40 * CRYSTAL_PRICE, crystals: 7 });
	});

	test("the keepers have the names of their places", () => {
		let names = (["guild", "shop", "smith"] as const).map((id) => keeperName(t, id, 1.5));
		expect(names).toEqual(["The Guild", "The stall", "The forge"]);
		expect(keeperName(t, "smith")).toBe("Bruno");
	});

	test("the keeper says so first, and that they pay the same", () => {
		expect(greetingOf(t, "shop", "shop", 1.5)).toMatch(/costs more/);
		expect(greetingOf(t, "smith", "repair", 1.5)).toMatch(/costs more/);
		expect(greetingOf(t, "smith", "sale", 1.5)).toMatch(/same as in town/);
		expect(greetingOf(t, "shop", "shop")).not.toMatch(/costs more/);
	});
});

test("a hunt shows the foe it asks for, and the floors to look on once one was met", () => {
	let progress = progressWith({ deepest: 20 });
	let board = () => countersFor("guild", progress).flatMap(({ offers }) => offers);
	let hunt = () => board().find(({ foe }) => foe !== undefined);
	while (hunt() === undefined) progress.day++;
	let { foe, icon, note } = hunt()!;
	expect(icon).toBeUndefined();
	expect(note).not.toMatch(/floor/);
	progress.bestiary.pages = [{ species: foe!, met: [], beaten: 0, champions: 0, depths: [] }];
	expect(hunt()!.note).toMatch(/^(Found on floors? \d|Not on any floor)/);
	progress.bestiary.pages = [];
	expect(isSuccess(hunt()!.run(progress))).toBe(true);
	expect(progress.bestiary.asked).toEqual([foe]);
	expect(board().find(({ id }) => id === "hand-in")!.foe).toBe(foe);
});

test("the smith forges the weapon of Tiamat again for whoever has it, and only in the town", () => {
	let progress = progressWith({ coins: 90_000 });
	let kindsAt = (priceRate?: number) =>
		countersOf("smith", { t, seed: 7, progress, look: DEFAULT_LOOK, color: null, priceRate })
			.filter(({ id }) => id === "reforge")
			.flatMap(({ offers }) => offers);
	expect(kindsAt()).toEqual([]);
	progress.bag.items.push(makeSetPiece(7, "tiamat-hand", 8, "long-sword"));
	expect(kindsAt()).toHaveLength(WEAPON_KINDS.length - 1);
	expect(kindsAt(1.5)).toEqual([]);

	let offer = find("smith", progress, "reforge:bow");
	expect(offer).toMatchObject({ reason: null, thanks: t("trade.keepers.smith.reforged") });
	expect(offer.ask).toBeDefined();
	expect(isFailure(offer.run(progress))).toBe(false);
	expect(progress.coins).toBe(90_000 - offer.price!);
	expect(progress.bag.items).toMatchObject([{ unique: "tiamat-hand", weapon: "bow" }]);
	progress.coins = 0;
	expect(find("smith", progress, "reforge:spear").reason).toBe(t("trade.reasons.no-coins"));
});
