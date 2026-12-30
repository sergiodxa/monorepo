/**
 * Selling several things at once: the total is the sum of each price alone, all of it goes through or none,
 * and nothing worn, mythic or of a set can be among them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Progress } from "~/app/services/game/types";

import { plainShield, plainWeapon } from "~/app/services/game/gear";
import { createPart } from "~/app/services/game/items";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { makeSetPiece } from "~/app/services/game/loot";
import { startGame } from "~/app/test/game";
import { pieceNamed } from "~/app/test/named";

import type { Counter, Deal } from "../trade-offers";

import { translatorFor } from "../language";
import { countersOf, directOf, sellTogether } from "../trade-offers";

import type { Dealing } from "./dealing";

import { bankDesks, sellAllToBank } from "./bank-desk";
import { askTogether, markedOf, namesOf, totalOf } from "./selling";

const SEED = 7;

const t = translatorFor("en");

/** A character with two plain pieces, a mythic one and one of a set in the bag, and three potions. */
function traveler(): Progress {
	let { progress } = startGame(SEED);
	progress.bag.items = [
		plainShield("shield-1", "iron"),
		plainWeapon("sword-1", "steel", "short-sword"),
		pieceNamed("mjolnir"),
		makeSetPiece(SEED, "tiamat-head", 9),
	];
	progress.belt.potions = 3;
	return progress;
}

/** What a building buys and sells for a character. */
function customerOf(progress: Progress, pouch?: number) {
	return { t, seed: SEED, progress, look: DEFAULT_LOOK, color: null, pouch };
}

/** The part of a building where the character sells. */
function saleAt(building: "smith" | "shop", progress: Progress, pouch?: number): Counter {
	return countersOf(building, customerOf(progress, pouch)).find(({ id }) => id === "sale")!;
}

/** What the bank buys from a character. */
function bankSales(patron: Progress): ReadonlyArray<Dealing> {
	return bankDesks({ t, seed: SEED, patron }).find(({ id }) => id === "sell")!.offers;
}

/** The ids of some offers, all of them marked. */
function allOf(offers: ReadonlyArray<{ id: string }>): Set<string> {
	return new Set(offers.map(({ id }) => id));
}

describe("what can be marked", () => {
	test("leaves out the mythic piece and the one of a set, which say why", () => {
		let { offers } = saleAt("smith", traveler());
		let marked = markedOf(offers, allOf(offers));

		expect(marked.map(({ id }) => id)).toEqual(["sell:shield-1", "sell:sword-1"]);
		let refused = offers.filter(({ reason }) => reason !== null).map(({ id }) => id);
		expect(refused).toEqual(["sell:mjolnir", "sell:set-tiamat-head"]);
	});

	test("has nothing the character wears", () => {
		let progress = traveler();
		let worn = Object.values(progress.gear).flatMap((piece) => piece?.id ?? []);
		let sold = [...saleAt("smith", progress).offers, ...bankSales(progress)].map(({ id }) => id);

		expect(worn.length).toBeGreaterThan(0);
		for (let id of worn) expect(sold).not.toContain(`sell:${id}`);
	});

	test("has each potion of the belt by itself", () => {
		let progress = traveler();
		let { offers } = saleAt("shop", progress);
		let potions = offers.filter(({ id }) => id.startsWith("sell-potion:"));
		expect(potions).toHaveLength(3);

		let sale = sellTogether(customerOf(progress), potions.slice(0, 2))!;
		expect(isSuccess(sale.run(progress))).toBe(true);
		expect(progress.belt.potions).toBe(1);
	});
});

describe("selling them together", () => {
	test("pays what each one pays alone, and takes only those", () => {
		let progress = traveler();
		let { offers } = saleAt("smith", progress);
		let marked = markedOf(offers, allOf(offers));
		let alone = marked.map((offer) => {
			let copy = structuredClone(progress);
			offer.run(copy);
			return copy.coins - progress.coins;
		});
		let before = progress.coins;

		let sale = sellTogether(customerOf(progress), marked)!;
		expect(sale.price).toBe(totalOf(marked));
		expect(isSuccess(sale.run(progress))).toBe(true);

		expect(progress.coins - before).toBe(alone[0]! + alone[1]!);
		expect(progress.bag.items.map(({ id }) => id)).toEqual(["mjolnir", "set-tiamat-head"]);
	});

	test("changes nothing when one of them cannot go", () => {
		let progress = traveler();
		let { offers } = saleAt("smith", progress);
		let before = structuredClone(progress);

		let sale = sellTogether(customerOf(progress), offers as ReadonlyArray<Deal>)!;
		expect(isFailure(sale.run(progress))).toBe(true);

		expect(progress).toEqual(before);
	});

	test("takes monster parts with the rest", () => {
		let progress = traveler();
		progress.bag.items = [createPart("wing", 3), createPart("bone", 2)];
		let { offers } = saleAt("shop", progress);
		let parts = offers.filter(({ id }) => id.startsWith("sell:part-"));
		let before = progress.coins;

		expect(parts).toHaveLength(2);
		expect(isSuccess(sellTogether(customerOf(progress), parts)!.run(progress))).toBe(true);
		expect(progress.coins - before).toBe(totalOf(parts));
		expect(progress.bag.items).toEqual([]);
	});

	test("always asks, and with nothing marked there is nothing to do", () => {
		let progress = traveler();
		let { offers } = saleAt("shop", progress);
		let potions = offers.filter(({ id }) => id.startsWith("sell-potion:"));

		expect(sellTogether(customerOf(progress), [])).toBeUndefined();
		expect(sellTogether(customerOf(progress), potions.slice(0, 1))!.ask).toBeDefined();
		expect(sellTogether(customerOf(progress), potions)!.ask?.note).toContain(
			String(totalOf(potions)),
		);
	});

	test("empties the pouch only when its crystals are among them", () => {
		let progress = traveler();
		let { offers } = saleAt("shop", progress, 12);
		let isPouch = ({ emptiesPouch }: Deal) => emptiesPouch === true;
		let rest = offers.filter((offer) => !isPouch(offer) && offer.reason === null);
		let customer = customerOf(progress, 12);

		expect(sellTogether(customer, offers.filter(isPouch))!.emptiesPouch).toBe(true);
		expect(sellTogether(customer, rest)!.emptiesPouch).toBe(false);
	});

	test("the bank takes them the same way", () => {
		let patron = traveler();
		let marked = markedOf(bankSales(patron), allOf(bankSales(patron)));
		let before = patron.coins;
		let sale = sellAllToBank({ t, seed: SEED, patron }, marked)!;

		expect(marked.map(({ id }) => id)).toEqual(["sell:shield-1", "sell:sword-1"]);
		expect(sale.action.kind === "do" && sale.action.run(patron)).toBe(null);
		expect(patron.coins - before).toBe(totalOf(marked));
		expect(patron.bag.items).toHaveLength(2);
	});
});

describe("the question", () => {
	test("names each thing once with how many there are, the rarest first", () => {
		let offer = (name: string, price: number) => ({
			id: name,
			name,
			price,
			note: "",
			reason: null,
		});
		let rare = { ...offer("Crown", 5), item: pieceNamed("gram") };
		let list = namesOf(t, [offer("Potion", 9), offer("Potion", 9), rare]);

		expect(list.startsWith("Crown, Potion")).toBe(true);
		expect(list).toContain("2");
	});

	test("counts what does not fit, and tells the total", () => {
		let offers = Array.from({ length: 11 }, (_, index) => ({
			id: `${index}`,
			name: `Thing ${index}`,
			price: 10,
			note: "",
			reason: null,
		}));
		let { note, title } = askTogether(t, offers);

		expect(title).toContain("11");
		expect(note).toContain("3");
		expect(note).toContain("110");
		expect(note).not.toContain("Thing 9");
	});
});

describe("what the bar does by itself", () => {
	test("the Guild buys the crystals and sells its next bag without a list", () => {
		let progress = { ...traveler(), crystals: 5 };
		let direct = countersOf("guild", customerOf(progress)).map((part) => directOf(part)?.id);
		expect(direct).toEqual(["sell", undefined, expect.stringMatching(/^bag:/)]);
	});

	test("a debt with the Guild has an option of its own, there while it lasts", () => {
		let progress = traveler();
		let ids = () => countersOf("guild", customerOf(progress)).map(({ id }) => id);
		expect(ids()).not.toContain("debt");
		progress.economy.guildDebt = 40;
		expect(ids()).toContain("debt");
	});

	test("a list down to one thing stays a list", () => {
		let part = { offers: saleAt("smith", traveler()).offers.slice(0, 1) };
		expect(directOf(part)).toBeUndefined();
	});
});
