/**
 * The bank and the workshop charge what they show, refuse with a reason, ask before anything that takes
 * coins or items for good, and change nothing by being looked at.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Stirring } from "~/app/services/game/economy/state";
import type { Progress } from "~/app/services/game/types";

import { newEconomy } from "~/app/services/game/economy/state";
import { fundsOf } from "~/app/services/game/economy/state";
import { createPart } from "~/app/services/game/items";
import { makeSetPiece } from "~/app/services/game/loot";
import { SPECIES } from "~/app/services/game/types";
import { WEAPON_KINDS } from "~/app/services/game/types";
import { startGame } from "~/app/test/game";
import { pieceNamed } from "~/app/test/named";
import { undrawn } from "~/resources/art/pixel-font";
import en from "~/resources/locales/economy/en";
import es from "~/resources/locales/economy/es";
import itemsEn from "~/resources/locales/items/en";
import itemsEs from "~/resources/locales/items/es";

import { translatorFor } from "../language";

import type { Dealing, Desk, Step } from "./dealing";

import { bankDesks } from "./bank-desk";
import { letterText, newsText, noticeText } from "./news";
import { newDrafts, workshopDesks } from "./workshop-desk";

const SEED = 7;

/** A playthrough with some of it changed, which has reached floor 8. */
function progressWith(change: Partial<Progress> = {}): Progress {
	return { ...startGame(SEED).progress, economy: newEconomy(), deepest: 8, day: 5, ...change };
}

/** Everything the bank offers a playthrough. */
function bank(patron: Progress, language: "en" | "es" = "en"): Desk[] {
	return bankDesks({ t: translatorFor(language), seed: SEED, patron });
}

/** Everything the workshop offers a playthrough. */
function workshop(patron: Progress, step: Step | null = null, drafts = newDrafts(patron)): Desk[] {
	return workshopDesks({ t: translatorFor("en"), seed: SEED, patron }, drafts, step);
}

/** One offer of some parts, by its id. */
function find(desks: Desk[], id: string): Dealing | undefined {
	return desks.flatMap(({ offers }) => offers).find((offer) => offer.id === id);
}

/** Does an offer, answering why it was refused. */
function run(offer: Dealing | undefined, patron: Progress): string | null {
	if (offer?.action.kind !== "do") throw new Error("There is no such deal");
	return offer.action.run(patron);
}

/** A playthrough with money, debts, a full bag of parts and a home to buy. */
function busyProgress(): Progress {
	let progress = progressWith({ coins: 900 });
	progress.bag.items.push(createPart("bone", 9), createPart("hide", 9));
	progress.economy.savings = 400;
	progress.economy.guildDebt = 100;
	progress.economy.loans = [
		{ purpose: { kind: "home" }, owed: 600, installment: 200, next: 9, late: 0, missed: 0 },
	];
	return progress;
}

describe("the bank", () => {
	test("changes nothing by being looked at", () => {
		let progress = busyProgress();
		let before = structuredClone(progress);
		bank(progress);
		workshop(progress);
		expect(progress).toEqual(before);
	});

	test("does every deal it does not refuse, and refuses the rest with the reason it showed", () => {
		for (let offer of bank(busyProgress()).flatMap(({ offers }) => offers)) {
			expect([offer.id, run(offer, busyProgress()) === null]).toEqual([
				offer.id,
				offer.reason === null,
			]);
		}
	});

	test("asks before selling, paying, borrowing and moving, and not before saving", () => {
		for (let { id, offers } of bank(busyProgress())) {
			for (let { action } of offers) {
				expect(action.kind === "do" && action.ask !== undefined).toBe(id !== "savings");
			}
		}
	});

	test("charges the price it shows for a payment", () => {
		for (let id of ["payWeek:home", "payAll:home", "pay-guild"]) {
			let progress = busyProgress();
			let offer = find(bank(progress), id);
			expect(run(offer, progress)).toBeNull();
			expect(fundsOf(progress)).toBe(1300 - offer!.price!);
		}
	});

	test("in a safe zone keeps savings and lends, says its fee, and takes what it says", () => {
		let patron = busyProgress();
		let desks = bankDesks({ t: translatorFor("en"), seed: SEED, patron, bank: "zone" });
		expect(desks.map(({ id }) => id)).toEqual(["savings", "debts"]);
		let offer = desks[0]!.offers[0]!;
		expect(offer.note).toContain("90");
		expect(offer.note).toContain("810");
		expect(run(offer, patron)).toBeNull();
		expect([patron.coins, patron.economy.savings]).toEqual([0, 1210]);
	});

	test("in a city does all it does in town, and says why its loans cost more", () => {
		let patron = progressWith({ coins: 40, deepest: 12 });
		let [town, city] = (["town", "city"] as const).map((where) =>
			bankDesks({ t: translatorFor("en"), seed: SEED, patron, bank: where }),
		);
		expect(city!.map(({ id }) => id)).toEqual(town!.map(({ id }) => id));
		let terms = (desks: Desk[]) =>
			desks.flatMap(({ offers }) => offers).find(({ id }) => id.startsWith("borrow:"))!.action as {
				ask?: { note: string };
			};
		expect(terms(city!).ask?.note).toContain("danger");
		expect(terms(town!).ask?.note).not.toContain("danger");
	});

	test("asks for what is late before the next week", () => {
		let progress = busyProgress();
		progress.economy.loans[0]!.late = 200;
		let offer = find(bank(progress), "payLate:home");
		expect(offer?.price).toBe(200);
		expect(offer?.note).toContain("late");
	});

	test("takes the item it buys, and pays what it said", () => {
		let progress = busyProgress();
		let offer = find(bank(progress), "sell:part-bone");
		expect(run(offer, progress)).toBeNull();
		expect(progress.coins).toBe(900 + offer!.price!);
		expect(progress.bag.items.map(({ id }) => id)).toEqual(["part-hide"]);
	});

	test("shows a mythic piece without a price, and says why it stays", () => {
		let progress = busyProgress();
		progress.bag.items = [pieceNamed("mjolnir")];
		let offer = bank(progress).find(({ id }) => id === "sell")!.offers[0];
		expect(offer).toMatchObject({ price: null });
		expect(offer?.reason).toMatch(/only one/i);
		expect(offer?.note).not.toContain("buys anything");
		expect(run(offer, progress)).not.toBeNull();
		expect(progress.bag.items).toHaveLength(1);
	});

	test("lends what is missing for a piece on sale, which goes in the bag with nothing left to pay", () => {
		let progress = progressWith({ coins: 40, deepest: 12 });
		progress.economy.savings = 60;
		let offers = bank(progress).find(({ id }) => id === "debts")!.offers;
		let offer = offers.find(({ id }) => id.startsWith("borrow:"));
		expect(offer).toBeDefined();
		expect(run(offer, progress)).toBeNull();
		expect(fundsOf(progress)).toBe(0);
		expect(progress.bag.items).toHaveLength(1);
		expect(progress.economy.loans).toMatchObject([
			{ purpose: { kind: "equipment", item: progress.bag.items[0]!.id } },
		]);
	});

	test("refuses to lend for a piece when the bag has no room, and lends nothing", () => {
		let progress = progressWith({ coins: 40, deepest: 12 });
		progress.bag.items = Array.from({ length: 200 }, () => createPart("bone"));
		let offer = bank(progress)
			.flatMap(({ offers }) => offers)
			.find(({ id }) => id.startsWith("borrow:"));
		expect(run(offer, progress)).toBe("full");
		expect(progress.economy.loans).toEqual([]);
	});

	test("sells the next home with a loan for what is missing", () => {
		let progress = progressWith({ coins: 5000 });
		expect(find(bank(progress), "home:buy")?.reason).not.toBeNull();
		expect(run(find(bank(progress), "home:buyWithLoan"), progress)).toBeNull();
		expect(progress.economy.home).toBe("cottage");
		expect(progress.coins).toBe(0);
	});

	test("has no home to sell in the mansion", () => {
		let progress = progressWith();
		progress.economy.home = "mansion";
		expect(bank(progress).at(-1)?.offers).toEqual([]);
	});
});

describe("the workshop", () => {
	test("orders the piece as it is prepared, for its price and the parts of the bag and the chest", () => {
		let progress = progressWith({ coins: 90_000 });
		progress.bag.items.push(createPart("bone", 1));
		progress.chest.items.push(createPart("bone", 5));
		let offer = find(workshop(progress), "order");
		expect(offer?.reason).toBeNull();
		expect(run(offer, progress)).toBeNull();
		expect(progress.coins).toBe(90_000 - offer!.price!);
		expect(progress.bag.items).toEqual([]);
		expect(progress.chest.items).toEqual([createPart("bone", 3)]);
		expect(progress.economy.artisans.smith.order).not.toBeNull();
	});

	test("forges the weapon of Tiamat again for whoever has it, also while it makes another piece", () => {
		let progress = progressWith({ coins: 90_000 });
		progress.bag.items.push(createPart("bone", 3));
		expect(find(workshop(progress), "open:reforge")).toBeUndefined();
		progress.bag.items.push(makeSetPiece(SEED, "tiamat-hand", 8, "long-sword"));
		run(find(workshop(progress), "order"), progress);
		expect(find(workshop(progress), "open:reforge")).toBeDefined();
		let kinds = workshop(progress, "reforge").flatMap(({ offers }) => offers);
		expect(kinds).toHaveLength(WEAPON_KINDS.length - 1);
		let before = progress.coins;
		let offer = find(workshop(progress, "reforge"), "reforge:bow");
		expect(offer?.reason).toBeNull();
		expect(run(offer, progress)).toBeNull();
		expect(progress.coins).toBe(before - offer!.price!);
		expect(progress.bag.items).toMatchObject([{ unique: "tiamat-hand", weapon: "bow" }]);
	});

	test("hands the piece over once it is ready, and keeps it while the bag is full", () => {
		let progress = progressWith({ coins: 90_000 });
		progress.bag.items.push(createPart("bone", 3));
		run(find(workshop(progress), "order"), progress);
		expect(run(find(workshop(progress), "collect"), progress)).toBe("unfinished");
		progress.day = progress.economy.artisans.smith.order!.ready;
		let full = structuredClone(progress);
		full.bag.items = Array.from({ length: 200 }, () => createPart("hide"));
		expect(run(find(workshop(full), "collect"), full)).toBe("full");
		expect(full.economy.artisans.smith.order).not.toBeNull();
		expect(run(find(workshop(progress), "collect"), progress)).toBeNull();
		expect(progress.bag.items).toMatchObject([{ type: "weapon", weapon: "long-sword" }]);
	});

	test("shows in every list what the whole commission would cost, and never lets go over two properties", () => {
		let progress = progressWith();
		let drafts = newDrafts(progress);
		for (let step of ["type", "material", "floor", "properties"] as const) {
			for (let { action, price } of workshop(progress, step).flatMap(({ offers }) => offers)) {
				expect(action.kind).toBe("pick");
				expect(price).toBeGreaterThan(0);
			}
		}
		drafts.smith = { ...drafts.smith, properties: 3, chosen: ["burn", "slow"] };
		let effects = workshop(progress, "chosen", drafts)[0]!.offers;
		expect(effects.filter(({ reason }) => reason === null).map(({ id }) => id)).toEqual([
			"pick:burn",
			"pick:slow",
		]);
	});

	test("keeps only what another piece can have too", () => {
		let progress = progressWith();
		let drafts = newDrafts(progress);
		drafts.smith = {
			...drafts.smith,
			piece: { type: "weapon", weapon: "bow" },
			material: "wood",
			properties: 1,
			chosen: ["bounce"],
		};
		let offer = find(workshop(progress, "type", drafts), "pick:spear");
		expect(offer?.action).toMatchObject({ draft: { material: "iron", chosen: [] } });
	});
});

describe("the texts", () => {
	test.each(SPECIES)("the news about a %s read well in both languages", (species) => {
		for (let language of ["en", "es"] as const) {
			for (let kind of ["outbreak", "rare", "wanderer"] as const) {
				let stirring = {
					id: "x",
					kind,
					floor: 3,
					species,
					since: 1,
					isKnown: false,
					isPosted: false,
				};
				let text = newsText(translatorFor(language), stirring);
				expect(text).not.toMatch(/[{}]|economy\./);
				expect(text).toContain("3");
			}
		}
	});

	test.each(["en", "es"] as const)(
		"the notice about a wanderer tells its day and floor in %s",
		(language) => {
			let one: Stirring = {
				id: "wanderer-7",
				kind: "wanderer",
				floor: 3,
				species: "lantern-moth",
				since: 7,
				isKnown: false,
				isPosted: false,
			};
			let t = translatorFor(language);
			let letter = {
				id: "letter-6",
				from: "adventurer-1",
				day: 6,
				about: "wanderer",
				isRead: false,
			} as const;
			let told = [
				newsText(t, one),
				letterText(t, { ...letter, floor: one.floor, species: one.species }),
			];
			for (let text of told) {
				expect(text).toMatch(/3.*7|7.*3/);
				expect(text).toContain(language === "en" ? "lantern moth" : "polilla del farol");
				expect(text).not.toMatch(/[{}]|economy\./);
			}
		},
	);

	test("a feminine species has its own words in Spanish", () => {
		let stirring = {
			id: "x",
			kind: "rare",
			floor: 3,
			since: 1,
			isKnown: false,
			isPosted: false,
		} as const;
		let t = translatorFor("es");
		expect(newsText(t, { ...stirring, species: "spider" })).toContain("una araña");
		expect(newsText(t, { ...stirring, species: "bat" })).toContain("un murciélago");
	});

	test("each piece of news of the morning has its notice", () => {
		let t = translatorFor("es");
		expect(noticeText(t, { kind: "paid", loan: "home", coins: 50, left: 0 })).toContain("último");
		expect(noticeText(t, { kind: "paid", loan: "home", coins: 50, left: 70 })).toContain("70");
		expect(noticeText(t, { kind: "missed", loan: "home", coins: 60, missed: 1 })).toContain("60");
		expect(noticeText(t, { kind: "ready", artisan: "jeweler" })).toContain("Anselmo");
	});

	test("can all be written with the game's letters", () => {
		let all = JSON.stringify([en, es, itemsEn, itemsEs]).replaceAll(/\\[nt"]/g, " ");
		expect(undrawn(all).filter((letter) => !"{}[]*|$\\".includes(letter))).toEqual([]);
	});
});
