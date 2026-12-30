/**
 * The counter of the kitchen shows the cook beside the dish of the day, and opens on the choice that spends nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import { LANGUAGES, translatorFor } from "~/app/services/play/language";

import { KitchenMenu } from "./kitchen-menu";

test.each(LANGUAGES)(
	"in %s the cook is seen beside the words, and nothing is spent",
	async (language) => {
		let shown = await renderToString(
			<KitchenMenu id="k" t={translatorFor(language)} dish={3} price={40} refusal={null} />,
		);
		expect(shown).toContain("data-face");
		expect(shown).toContain("40");
		let buttons = shown.match(/<button[^>]*>/g) ?? [];
		expect(buttons).toHaveLength(2);
		expect(buttons[0]).toContain("autofocus");
	},
);
