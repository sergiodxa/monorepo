/**
 * The notice board of the Guild in every language: that everybody's paper tells all there is to know
 * before signing, that the pointer starts where nothing is spent, and what an empty board says.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import type { Offer } from "~/app/services/game/companions/hiring";

import { COMPANION_IDS } from "~/app/services/game/companions/cast";
import { styleFor } from "~/app/services/game/companions/forerunner";
import { WORSHIPS } from "~/app/services/game/guildmates/cast";
import { LANGUAGES, translatorFor } from "~/app/services/play/language";

import { CompanyMenu } from "./company-menu";

/** The paper of somebody. */
function offerOf(who: Offer["who"], change: Partial<Offer> = {}): Offer {
	return {
		...styleFor(who, "thor"),
		who,
		god: who === "noa" ? "thor" : WORSHIPS[who],
		floor: 12,
		level: 3,
		letter: "B",
		trust: 1,
		price: 315,
		isHired: false,
		isGuest: false,
		refusal: null,
		...change,
	};
}

/** The words of the board, and its buttons with the focused one marked. */
async function read(
	t: ReturnType<typeof translatorFor>,
	offers: Offer[],
	most = 2,
): Promise<{ words: string; buttons: string[] }> {
	let places = { count: offers.filter(({ isHired }) => isHired).length, most };
	let html = await renderToString(
		<CompanyMenu
			id="w"
			t={t}
			says=""
			offers={offers}
			chosen={offers[0] ?? null}
			coins={1000}
			places={places}
		/>,
	);
	let buttons = (html.match(/<button[^>]*>/g) ?? []).map((tag) => {
		let intent = /value="([^"]*)"/.exec(tag)?.[1] ?? "";
		return tag.includes("autofocus") ? `>${intent}` : intent;
	});
	let words = html
		.replace(/<style[\s\S]*?<\/style>/g, "")
		.replace(/<[^>]*>/g, " ")
		.replace(/\s+/g, " ");
	return { words, buttons };
}

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	test.each(COMPANION_IDS)("the paper of %s tells everything before signing", async (who) => {
		let offer = offerOf(who);
		let { buttons, words } = await read(t, [offer]);
		for (let text of [
			t(`people.${who}.name`),
			t(`gods.${offer.god}.name`),
			t(`company.ways.${offer.way}.name`),
			t(`company.ways.${offer.way}.about`),
			t(`company.signatures.${who}.name`),
			t(`company.signatures.${who}.about`),
			t("company.trust.1"),
			t("company.price", { price: 315 }),
			t("company.share", { share: 15 }),
		])
			expect(words).toContain(text);
		expect(words).not.toMatch(/company\.|\{\$/);
		expect(buttons).toEqual([`>trade:${who}`, "back"]);
	});

	test("somebody hired shows what letting them go gives back", async () => {
		let { words } = await read(t, [offerOf("adventurer-2", { isHired: true })]);
		expect(words).toContain(t("company.hired"));
		expect(words).toContain(t("company.back"));
		expect(words).not.toContain(t("company.share", { share: 15 }));
	});

	test("an empty board says why, before the first trip and on a day without papers", async () => {
		let before = await read(t, [], 0);
		expect(before.words).toContain(t("company.empty.before"));
		expect(before.buttons).toEqual([">back"]);
		expect((await read(t, [], 1)).words).toContain(t("company.empty.today"));
	});
});
