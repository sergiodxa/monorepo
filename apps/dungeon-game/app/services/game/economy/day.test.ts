/**
 * A new day collects payments, tells what is ready and brings the letters, each once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Morning } from "./day";
import type { EconomyProgress } from "./state";

import { passDay } from "./day";
import { newEconomy } from "./state";
import { accountWith } from "./test-accounts";

/** A morning at home, in a dungeon where an outbreak begins every day. */
const MORNING: Morning = {
	seed: 5,
	speciesAt: () => ["bat"],
	unrest: 100,
	isInTown: true,
	owns: () => true,
};

/** An economy with a payment due and a piece ready on day 10. */
const DUE: Partial<EconomyProgress> = {
	loans: [{ purpose: { kind: "home" }, owed: 200, installment: 100, next: 10, late: 0, missed: 0 }],
	artisans: {
		...newEconomy().artisans,
		smith: {
			received: 1,
			order: {
				id: "smith-order-1",
				ready: 10,
				request: {
					piece: { type: "shield" },
					material: "iron",
					level: 1,
					properties: 0,
					chosen: [],
				},
			},
		},
	},
};

test("brings the payment, the finished piece and the letter of the day", () => {
	let account = accountWith({ coins: 150, reputation: 70, economy: DUE });
	let { account: next, news } = passDay(account, MORNING);

	expect(news.slice(0, 3)).toMatchObject([
		{ kind: "paid", coins: 100 },
		{ kind: "ready", artisan: "smith" },
		{ kind: "letter", letter: { about: "outbreak", species: "bat", day: 10 } },
	]);
	expect(next.coins).toBe(50);
	let tomorrow = passDay({ ...next, day: 11 }, MORNING).news;
	expect(tomorrow.some(({ kind }) => kind === "paid" || kind === "ready")).toBe(false);
});

test("keeps an outbreak quiet for someone without a good name, and leaves the old day as it was", () => {
	let account = accountWith();
	let before = structuredClone(account);
	let { account: next, news } = passDay(account, MORNING);

	expect(news).toEqual([]);
	expect(next.economy.stirrings.some(({ kind, isKnown }) => kind === "outbreak" && !isKnown)).toBe(
		true,
	);
	expect(account).toEqual(before);
});
