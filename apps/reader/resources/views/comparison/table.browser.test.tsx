/**
 * Holds the comparison to a phone's width: both readers' columns are on screen at once, which is
 * what lets anybody compare them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { createTranslator } from "@sdxc/i18n";
import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import { bindFigures } from "~/resources/components/marketing/landing-translate";
import en from "~/resources/locales/en";
import ComparisonTable from "~/resources/views/comparison/table";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** English copy, built here because the app's translator also wires the server logger. */
const translate = createTranslator({
	resources: { en },
	supportedLanguages: ["en"],
	fallbackLanguage: "en",
});

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

test.each(["feedly", "inoreader", "feedbin", "newsblur"] as const)(
	"shows both columns against %s on a phone",
	async (slug) => {
		await page.viewport(375, 812);
		mounted = render(<ComparisonTable t={bindFigures(translate("en").t, {})} slug={slug} />);
		let table = mounted.container.querySelector("table");
		let scroller = table?.parentElement;
		if (!table || !scroller) throw new Error("The table is missing");

		expect(table.offsetWidth).toBeLessThanOrEqual(scroller.clientWidth);
	},
);
