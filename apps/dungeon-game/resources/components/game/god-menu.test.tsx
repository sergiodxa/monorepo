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

	test("promises nothing the game does not have yet", async () => {
		let html = (await altarOf(god, null)) + (await altarOf(god, null, "es"));

		expect(html).not.toMatch(/\b(bow|spell|arco|hechizo)s?\b/i);
	});
});
