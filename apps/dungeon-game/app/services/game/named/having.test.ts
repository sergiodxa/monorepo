/**
 * The rules of the pieces with a name: each comes out once while the playthrough has it, wherever it is, a
 * mythic one never becomes coins, and one that was sold or is gone can come out again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Trade } from "../trade";
import type { Equipment, Fixture, Item, Progress, Rarity, UniqueId } from "../types";

import { goDown, readyProgress, startGame } from "../../../test/game";
import { pieceNamed } from "../../../test/named";
import { robBags } from "../bags";
import { WOUNDS } from "../balance";
import { noteFall } from "../below";
import { passMorning } from "../days";
import { sellToBank } from "../economy/bank";
import { Game } from "../engine";
import { createFoe } from "../foes/create";
import { isEquipment, isTrophy, UNIQUE_PIECES } from "../items";
import { DEFAULT_LOOK } from "../look";
import { findMythic, makeEquipment, openChest, spoilsOf } from "../loot";
import { namesInUse } from "../magic/objects";
import { buyOffer, sellItem, stockToday } from "../market";
import { readSave, SAVE_VERSION } from "../save";
import { buyGear, tradeInValue } from "../trade";

import { namesHad } from "./having";

/** The names luck can find. */
const FINDABLE = namesInUse().filter((unique) => !isTrophy({ unique }));

/** A playthrough with some pieces in the chest at home, which has room for all. */
function keeping(names: ReadonlyArray<UniqueId>): Progress {
	let progress = readyProgress();
	progress.chest.items = names.map((name) => pieceNamed(name));
	return progress;
}

/** Why a trade could not be done, or null for one that was. */
function reasonOf(trade: Trade): string | null {
	return isFailure(trade) ? trade.error.reason : null;
}

/** The names many champions of a deep floor leave, each one kept at home before the next falls. */
function beatMany(progress: Progress, count: number): UniqueId[] {
	let game = new Game(3, progress);
	goDown(game);
	game.floor = 80;
	game.room.world!.kind = "champion";
	let found: UniqueId[] = [];
	for (let one = 0; one < count; one++) {
		game.room.foes = [];
		game.room.fixtures = [];
		noteFall(game, createFoe(1, "skeleton", { x: 160, y: 120 }));
		for (let { item } of game.room.fixtures) {
			if (item === undefined || !isEquipment(item) || item.unique === null) continue;
			found.push(item.unique);
			progress.chest.items.push(item);
		}
	}
	return found;
}

/** The rarities of what many chests, bodies or common foes of the deepest floors hold, for somebody with much luck. */
function plainFinds(find: (progress: Progress) => ReadonlyArray<Item>): Set<Rarity> {
	let progress = readyProgress();
	let finds = Array.from({ length: 6000 }, () => find(progress)).flat();
	return new Set(finds.filter(isEquipment).map(({ rarity }) => rarity));
}

describe("a piece with a name", () => {
	test("is never in a chest or left by a foe like any other", () => {
		let making = { level: 100, fortune: 0.4 };
		let chests = plainFinds((progress) => [openChest(3, progress, making).item ?? []].flat());
		expect(chests).toContain("epic");
		expect(chests).not.toContain("legendary");
		expect(chests).not.toContain("mythic");

		let foe = createFoe(1, "goblin", { x: 0, y: 0 }, { floor: 100, strong: true });
		foe.rare = true;
		let foes = plainFinds((progress) => spoilsOf(3, progress, foe, making));
		expect(foes).toContain("epic");
		expect(foes).not.toContain("legendary");
		expect(foes).not.toContain("mythic");
	});

	test("comes from champions once, until every one was found, and epic ones after that", () => {
		let found = beatMany(readyProgress(), 6000);
		expect(found.length).toBeGreaterThan(20);
		expect(new Set(found).size).toBe(found.length);
		expect(beatMany(keeping(FINDABLE), 1500)).toEqual([]);
	});

	test("comes out again once the one before it was sold", () => {
		let all = keeping(FINDABLE.filter((name) => name !== "gram"));
		expect(new Set(beatMany(all, 3000))).toEqual(new Set(["gram"]));
	});

	test("counts wherever it is", () => {
		let gram = pieceNamed("gram");
		let places: Record<string, (progress: Progress) => void> = {
			worn: ({ gear }) => void (gear.right = gram as typeof gear.right),
			bag: ({ bag }) => void bag.items.push(gram),
			chest: ({ chest }) => void chest.items.push(gram),
			fallen: ({ bags }) => {
				bags.push({
					floor: 9,
					room: 0,
					x: 0,
					y: 0,
					crystals: 0,
					count: 0,
					coins: 0,
					items: [gram],
				});
			},
			"on sale": ({ market }) => void market.found.push(gram),
			"with a friend": ({ market }) => {
				market.lost.push({ bag: "a", items: [gram.id], friend: "adventurer-1", kept: gram });
			},
			"with a rival": ({ rivals }) => {
				rivals.waiting.push({
					id: "a",
					name: "a",
					species: "wolf",
					floor: 3,
					room: 1,
					x: 0,
					y: 0,
					rank: rivals.waiting[0]?.rank ?? ("champion" as never),
					traits: [],
					holds: {
						crystals: 0,
						count: 0,
						items: [gram],
					},
				});
			},
		};
		for (let [place, put] of Object.entries(places)) {
			let progress = readyProgress();
			expect(namesHad(progress).has("gram"), place).toBe(false);
			put(progress);
			expect(namesHad(progress).has("gram"), place).toBe(true);
		}
	});

	test("counts on the floors of the trip, also held by somebody who got up", () => {
		let game = startGame(3);
		goDown(game);
		game.room.fixtures.push({ kind: "loot", x: 50, y: 50, item: pieceNamed("gram") } as Fixture);
		let foe = createFoe(1, "skeleton", { x: 60, y: 60 }, { floor: 1 });
		game.room.foes = [{ ...foe, risen: { item: pieceNamed("fenrir"), who: 0 } }];
		game.travelTo(2);
		expect([...namesHad(game.progress, game.roomsWalked)].sort()).toEqual(["fenrir", "gram"]);
		game.travelTo(0);
		expect(namesHad(game.progress, game.roomsWalked).size).toBe(0);
	});
});

describe("the mythic piece of the one who guards the Abyss", () => {
	let mythic = FINDABLE.filter((name) => UNIQUE_PIECES[name].rarity === "mythic");
	let weapons = mythic.filter((name) => UNIQUE_PIECES[name].type === "weapon");
	let given = (names: ReadonlyArray<UniqueId>, seed: number): Equipment => {
		return findMythic(seed, readyProgress(), { level: 75, taken: () => new Set(names) });
	};

	test("is a weapon the character does not have, then any other, and an epic one at last", () => {
		let seeds = Array.from({ length: 30 }, (_, seed) => seed);
		let [last, ...others] = weapons;
		expect(new Set(seeds.map((seed) => given(others, seed).unique))).toEqual(new Set([last]));
		for (let seed of seeds) {
			let piece = given(weapons, seed);
			expect(piece.rarity).toBe("mythic");
			expect(weapons).not.toContain(piece.unique);
			expect(given(mythic, seed)).toMatchObject({ rarity: "epic", unique: null });
		}
	});
});

describe("a mythic piece", () => {
	/** A playthrough with a piece in the bag and coins to spare. */
	let carrying = (...items: Item[]): Progress => {
		let progress = { ...readyProgress(), coins: 99_999 };
		progress.bag.items = items;
		return progress;
	};

	test("is not bought by the smith, the shop or the bank, which say why", () => {
		let progress = carrying(pieceNamed("mjolnir"), pieceNamed("draupnir"));
		expect(reasonOf(sellItem(progress, "smith", "mjolnir"))).toBe("mythic");
		expect(reasonOf(sellItem(progress, "shop", "draupnir"))).toBe("mythic");
		let bank = sellToBank(progress, pieceNamed("mjolnir"));
		expect(isFailure(bank) && bank.error.reason).toBe("mythic");
		expect(progress.bag.items).toHaveLength(2);
		expect(progress.coins).toBe(99_999);
	});

	test("is never handed in for a new one", () => {
		let progress = carrying();
		progress.gear.right = pieceNamed("excalibur") as typeof progress.gear.right;
		expect(tradeInValue(progress, "sword", "right")).toBe(0);
		expect(reasonOf(buyGear(progress, "sword", "steel", "right"))).toBe("mythic");
		expect(progress.gear.right?.unique).toBe("excalibur");
	});

	test("is never taken back by the bank, and its loan stays until it is paid", () => {
		let morning = (unique: UniqueId) => {
			let progress = readyProgress();
			progress.chest.items = [pieceNamed(unique)];
			progress.coins = 0;
			let purpose = { kind: "equipment", item: unique } as const;
			let loan = { purpose, owed: 500, installment: 100, next: progress.day, late: 100, missed: 2 };
			progress.economy.loans = [loan as (typeof progress.economy.loans)[number]];
			let game = startGame(3, progress);
			passMorning(game);
			let { chest, economy } = game.progress;
			return { kept: chest.items.length, loans: economy.loans.length };
		};
		expect(morning("gram")).toEqual({ kept: 0, loans: 0 });
		expect(morning("mjolnir")).toEqual({ kept: 1, loans: 1 });
	});

	test("lost in a fall can be on sale, and be bought back", () => {
		let isOnSale = false;
		for (let seed = 0; seed < 40 && !isOnSale; seed++) {
			let progress = carrying();
			let items = [pieceNamed("mjolnir")];
			progress.bags = [{ floor: 1, room: 0, x: 0, y: 0, crystals: 0, count: 0, coins: 0, items }];
			robBags(seed, progress);
			isOnSale = progress.market.found.length > 0;
			if (!isOnSale) {
				expect(namesHad(progress).has("mjolnir")).toBe(progress.bags.length > 0);
				continue;
			}
			expect(stockToday(seed, progress, "smith").map(({ item }) => item.id)).toContain("mjolnir");
			expect(isSuccess(buyOffer(seed, progress, "smith", "mjolnir"))).toBe(true);
			expect(namesHad(progress).has("mjolnir")).toBe(true);
		}
		expect(isOnSale).toBe(true);
	});
});

test("a fall leaves a piece where it can be found again, and luck knows", () => {
	let progress = readyProgress();
	progress.bag.items = [pieceNamed("gram")];
	let game = startGame(3, progress);
	goDown(game);
	for (let one = 0; one < WOUNDS; one++) {
		game.hero.safe = 0;
		game.strikeHero({ power: 999, direction: { x: 0, y: 1 } });
	}
	expect(game.progress.bag.items).toEqual([]);
	expect(namesHad(game.progress, game.roomsWalked).has("gram")).toBe(true);
});

test("a save with four Grams keeps them all, sells each one, and finds no fifth until they are gone", async () => {
	let progress = { ...readyProgress(), coins: 0 };
	progress.gear.right = pieceNamed("gram", "gram-1") as typeof progress.gear.right;
	progress.bag.items = ["gram-2", "gram-3", "gram-4"].map((id) => pieceNamed("gram", id));
	let saved = { version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress };
	let read = await readSave(JSON.stringify(saved));
	if (!isSuccess(read)) throw read.error;
	let kept = read.data.progress;
	expect(kept.bag.items.map(({ id }) => id)).toEqual(["gram-2", "gram-3", "gram-4"]);
	expect(kept.gear.right?.unique).toBe("gram");

	let findsGram = () =>
		Array.from({ length: 3000 }, (_, one) => {
			let making = { level: 80, luck: 6, taken: () => namesHad(kept) };
			return makeEquipment(createRandom(one), `${one}`, making).unique;
		}).includes("gram");
	expect(findsGram()).toBe(false);
	for (let id of ["gram-2", "gram-3", "gram-4"]) {
		expect(isSuccess(sellItem(kept, "smith", id))).toBe(true);
	}
	expect(findsGram()).toBe(false);
	kept.gear.right = null;
	expect(findsGram()).toBe(true);
});
