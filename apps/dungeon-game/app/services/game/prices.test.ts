/**
 * The two prices of everything the character can own, tried over every kind, material, rarity, standing and
 * state: what is paid is under what is charged, wear lowers both, and no round of trades earns a coin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { readyProgress } from "../../test/game";

import type { Shape } from "./loot";
import type { Equipment, Item, Progress } from "./types";

import { PRICES_BELOW, STANDINGS } from "./balance";
import { sellToBank } from "./economy/bank";
import { GIFTS } from "./gifts";
import { takeItem } from "./inventory";
import { createPart, isDurable, materialsOf } from "./items";
import { SPELLS } from "./magic/spells";
import { buyOffer, sellItem, stockToday, trades } from "./market";
import { pricesOf } from "./prices";
import { newProgress } from "./start";
import { mendingPrice, repairItem, takeUsed } from "./trade";
import { PARTS, RARITIES, WEAPON_KINDS } from "./types";

/** A score of reputation of each standing. */
const REPUTATIONS = Object.values(STANDINGS);

/** How worn a piece can be, from almost broken to whole. */
const CONDITIONS = [0.001, 0.1, 0.35, 0.5, 0.6, 0.85, 0.99, 0.999, 1] as const;

/** What a piece can have been mended from; missing for one never mended. */
const MENDS = [undefined, 0.001, 0.35, 0.85] as const;

/** Every kind of piece. */
const SHAPES: ReadonlyArray<Shape> = [
	...WEAPON_KINDS.map((weapon) => ({ type: "weapon", weapon }) as const),
	{ type: "shield" },
	...(["head", "body", "feet"] as const).map((slot) => ({ type: "armor", slot }) as const),
	{ type: "accessory", shape: "ring" },
	{ type: "accessory", shape: "amulet" },
];

/** Every piece whole: each kind in each of its materials and rarities, for a shallow and a deep floor. */
function everyPiece(): Equipment[] {
	return SHAPES.flatMap((shape) => {
		let made = { id: "a", rarity: "common", level: 1, properties: [], unique: null } as const;
		let plain: Equipment[] =
			shape.type === "accessory"
				? [{ ...made, ...shape, properties: [] }]
				: materialsOf({ ...made, ...shape, material: "iron", condition: 1, properties: [] }).map(
						(material) => ({ ...made, ...shape, material, condition: 1, properties: [] }),
					);
		return plain.flatMap((piece) =>
			RARITIES.flatMap((rarity) => [1, 40].map((level) => ({ ...piece, level, rarity }))),
		);
	});
}

/** A piece in every state; only one for what never wears. */
function everyState(item: Equipment): Equipment[] {
	if (!isDurable(item)) return [item];
	return CONDITIONS.flatMap((condition) =>
		MENDS.map((mendedFrom) => ({ ...item, condition, mendedFrom })),
	);
}

/** Everything that is only carried. */
const CARRIED: ReadonlyArray<Item> = [
	...PARTS.flatMap((part) => [createPart(part), createPart(part, 7)]),
	...SPELLS.map((spell) => ({ type: "grimoire", id: spell, spell }) as const),
];

/** A playthrough seen with a reputation, with coins and some things in the bag. */
function seen(reputation: number, ...items: Item[]): Progress {
	let progress = { ...readyProgress(), coins: 10_000_000, reputation };
	progress.bag.items = items;
	return progress;
}

test("a shop pays more than the bank at every standing, the bad one included", () => {
	for (let reputation of REPUTATIONS) {
		for (let piece of everyPiece()) {
			let { bank, sell } = pricesOf({ reputation }, piece);
			expect(sell).toBeGreaterThan(bank);
		}
	}
});

describe("every item", () => {
	let all = [...everyPiece().flatMap(everyState), ...CARRIED];

	test("sells for less than it costs, in the town, in the bank and below, whatever the standing", () => {
		let wrong = all.filter((item) => {
			let paid = REPUTATIONS.flatMap((reputation) => {
				let { bank, sell } = pricesOf({ reputation }, item);
				return [bank, sell];
			});
			let charged = REPUTATIONS.flatMap((reputation) =>
				[1, PRICES_BELOW].map((rate) => pricesOf({ reputation }, item, { rate }).buy),
			);
			return Math.min(...paid) < 1 || Math.max(...paid) >= Math.min(...charged);
		});

		expect(all.length).toBeGreaterThan(10_000);
		expect(wrong).toEqual([]);
	});

	test("costs and pays less when it is damaged than when it is whole", () => {
		let wrong = REPUTATIONS.flatMap((reputation) =>
			all.filter((item) => {
				if (!isDurable(item) || item.condition === 1) return false;
				let worn = pricesOf({ reputation }, item);
				let whole = pricesOf({ reputation }, { ...item, condition: 1 });
				return worn.buy >= whole.buy || worn.sell >= whole.sell || worn.bank >= whole.bank;
			}),
		);

		expect(wrong).toEqual([]);
	});

	test("never earns a coin when it is mended to be sold", () => {
		let cheapest = seen(STANDINGS.excellent);
		let wrong = REPUTATIONS.flatMap((reputation) =>
			all.filter((item) => {
				if (!isDurable(item) || item.condition === 1) return false;
				let mended = seen(reputation, { ...item });
				repairItem(mended, item.id);
				let [whole] = mended.bag.items;
				let before = pricesOf({ reputation }, item);
				let after = pricesOf({ reputation }, whole!);
				let cost = mendingPrice(cheapest, item);
				return after.sell - cost > before.sell || after.bank - cost > before.bank;
			}),
		);

		expect(wrong).toEqual([]);
	});

	test("has the same prices wherever it came from", () => {
		let [piece] = everyPiece();
		let prices = ["found-3", "made-1", "smith-4-0"].map((id) =>
			pricesOf({ reputation: 50 }, { ...piece!, id }),
		);
		let gift = pricesOf({ reputation: 50 }, { ...piece!, isGift: true });

		expect(new Set([...prices, gift].map((one) => JSON.stringify(one))).size).toBe(1);
	});
});

test("below, everything sells for exactly what the town pays, and only costs more", () => {
	let all = [...everyPiece().flatMap(everyState), ...CARRIED];
	let wrong = REPUTATIONS.flatMap((reputation) =>
		all.filter((item) => {
			let town = pricesOf({ reputation }, item);
			let below = pricesOf({ reputation }, item, { rate: PRICES_BELOW });
			return below.sell !== town.sell || below.bank !== town.bank || below.buy <= town.buy;
		}),
	);

	expect(wrong).toEqual([]);
});

test("buying the stock of a month and selling it back always loses coins", () => {
	for (let reputation of REPUTATIONS) {
		for (let day = 1; day <= 30; day++) {
			for (let building of ["smith", "shop"] as const) {
				let progress = { ...seen(reputation), day };
				for (let { item } of stockToday(3, progress, building)) {
					let before = progress.coins;
					expect(isSuccess(buyOffer(3, progress, building, item.id))).toBe(true);
					expect(isSuccess(sellItem(progress, building, item.id))).toBe(true);
					expect(progress.coins).toBeLessThan(before);
				}
			}
		}
	}
});

test("nobody buys a piece the smith gave, however many times one is taken", () => {
	let progress = { ...readyProgress(), coins: 0 };
	for (let time = 0; time < 3; time++) {
		progress.gear.body = null;
		expect(isSuccess(takeUsed(progress, "armor"))).toBe(true);
		let given = progress.gear.body!;
		progress.gear.body = null;
		progress.bag.items = [given];

		expect(trades("smith", given)).toBe(false);
		expect(isFailure(sellItem(progress, "smith", given.id))).toBe(true);
		expect(isFailure(sellToBank(progress, given))).toBe(true);
		expect(takeItem(progress, "bag", given.id)).toBe(given);
	}
	expect(progress.coins).toBe(0);
});

describe("what a playthrough begins with", () => {
	let gifts = [
		newProgress().gear.body!,
		...Object.values(GIFTS).flatMap(({ left, right }) => [left, right].flatMap((one) => one ?? [])),
	];

	test.each([
		["a new playthrough", false],
		["one from before it could be sold", true],
	])("sells as any other piece in %s", (_, isMarked) => {
		let unsold = gifts.filter((gift) => {
			let progress = { ...readyProgress(), coins: 0 };
			let piece = { ...structuredClone(gift), ...(isMarked && { isGift: true }) };
			let { sell } = pricesOf(progress, piece);
			progress.bag.items = [piece];
			let building = (["smith", "shop"] as const).find((one) => trades(one, piece));
			return (
				building === undefined ||
				isFailure(sellItem(progress, building, piece.id)) ||
				progress.coins !== sell ||
				progress.bag.items.length > 0
			);
		});
		expect(gifts.length).toBeGreaterThan(20);
		expect(unsold).toEqual([]);
	});
});
