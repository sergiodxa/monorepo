/**
 * An altar tells what choosing its god means, opens on the answer that changes nothing, and has
 * nothing to choose once the character has a god.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import type { GodId } from "~/app/services/game/types";

import { GIFTS } from "~/app/services/game/gifts";
import { HARD_STARTS } from "~/app/services/game/gods";
import { GODS } from "~/app/services/game/types";
import { translatorFor } from "~/app/services/play/language";

import { GodMenu } from "./god-menu";

/** The dialog as the page gets it. */
function altarOf(god: GodId, chosen: GodId | null, language: "en" | "es" = "en"): Promise<string> {
	return renderToString(<GodMenu id="god" t={translatorFor(language)} god={god} chosen={chosen} />);
}

/** The buttons of the dialog, in order, as their tags. */
function buttonsOf(html: string): string[] {
	return html.match(/<button[^>]*>/g) ?? [];
}

describe.each(GODS)("the altar of %s", (god) => {
	test("opens on leaving it for later, and says the choice is for the whole game", async () => {
		let html = await altarOf(god, null);
		let [first, second] = buttonsOf(html);

		expect(html).toContain("for this whole game");
		expect(first).toMatch(/value="back"/);
		expect(first).toMatch(/autofocus/);
		expect(second).toMatch(/value="choose"/);
		expect(second).not.toMatch(/autofocus/);
	});

	test("only tells who the god is once one is chosen", async () => {
		let html = await altarOf(god, "tyr");

		expect(buttonsOf(html)).toHaveLength(1);
		expect(html).toContain("You worship Týr");
	});
});

describe("the grimoires of the chests", () => {
	test("are told at the altars of the gods who give a spell, and only there", async () => {
		let told = await Promise.all(
			GODS.map(async (god) => ((await altarOf(god, null)).includes("more grimoires") ? [god] : [])),
		);

		expect(told.flat()).toEqual(GODS.filter((god) => GIFTS[god].spells.length > 0));
	});
});

describe("the notice of a hard start", () => {
	test.each([
		["en", "A hard start: you fight from afar, with no shield."],
		["es", "Un comienzo difícil: peleás de lejos y sin escudo."],
	] as const)(
		"is told at the altar of Neith while there is a choice, in %s",
		async (language, notice) => {
			expect(await altarOf("neith", null, language)).toContain(notice);
			expect(await altarOf("neith", "tyr", language)).not.toContain(notice);
			expect(await altarOf("neith", "neith", language)).not.toContain(notice);
		},
	);

	test("is only at the altars of the gods who have one", async () => {
		let told = await Promise.all(
			GODS.map(async (god) => ((await altarOf(god, null)).includes("A hard start") ? [god] : [])),
		);

		expect(told.flat()).toEqual([...HARD_STARTS]);
	});
});
