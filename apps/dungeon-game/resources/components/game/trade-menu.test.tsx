/**
 * The note about an offer: both prices of a piece come first and a refusal right after, so the part that
 * is cut when there is no room left is the end of the comparison.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import type { Offer } from "~/app/services/play/trade-offers";

import { translatorFor } from "~/app/services/play/language";

import { TradeMenu } from "./trade-menu";

const OFFER: Offer = {
	id: "sell:1",
	name: "Iron sword",
	price: 40,
	earns: true,
	note: "Hits harder.",
	reason: null,
};

/** The words of a counter with one offer. */
async function read(offer: Offer): Promise<string> {
	let html = await renderToString(
		<TradeMenu
			id="w"
			t={translatorFor("en")}
			keeper="Bruno"
			says="Well?"
			standing={null}
			coins={5}
			sections={[{ id: "sale", name: "Sell", offers: [offer] }]}
			section="sale"
			isInside
			marks={new Set()}
		/>,
	);
	return html
		.replace(/<style[\s\S]*?<\/style>/g, "")
		.replace(/<[^>]*>/g, " ")
		.replace(/\s+/g, " ");
}

test("the prices come before the reason, and the reason before the comparison", async () => {
	let prices = { both: "Costs 90 and sells for 40.", wear: "The wear brings both down." };
	let words = await read({ ...OFFER, prices, reason: "Your bag is full." });

	expect(words).toContain(
		"Costs 90 and sells for 40. The wear brings both down. Your bag is full. Hits harder.",
	);
});

test("what has no prices says only its note", async () => {
	expect(await read(OFFER)).toMatch(/Hits harder\./);
	expect(await read({ ...OFFER, prices: null })).not.toMatch(/Costs|null/);
});
