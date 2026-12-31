/**
 * Holds the plans to a phone's width, so every plan is on screen beside the others, and their marks
 * to the middle of the row they answer for.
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
import PlansTable from "~/resources/components/marketing/plans-table";
import en from "~/resources/locales/en";
import es from "~/resources/locales/es";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** The app's own copy, built here because the app's translator also wires the server logger. */
const translate = createTranslator({
	resources: { en, es },
	supportedLanguages: ["en", "es"],
	fallbackLanguage: "en",
});

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

test("centers each mark on its row", async () => {
	await page.viewport(1280, 800);
	mounted = render(<PlansTable t={bindFigures(translate("en").t, {})} locale="en" />);
	let marks = [...mounted.container.querySelectorAll("td svg")];

	expect(marks.length).toBeGreaterThan(0);
	for (let mark of marks) {
		let row = mark.closest("td")?.getBoundingClientRect();
		let box = mark.getBoundingClientRect();
		if (!row) throw new Error("The mark is outside a cell");
		expect(Math.abs(box.top + box.height / 2 - (row.top + row.height / 2))).toBeLessThanOrEqual(
			1.5,
		);
	}
});

test.each(["en", "es"] as const)("shows every plan on a phone in %s", async (language) => {
	await page.viewport(375, 812);
	mounted = render(<PlansTable t={bindFigures(translate(language).t, {})} locale={language} />);
	let table = mounted.container.querySelector("table");
	let scroller = table?.parentElement;
	if (!table || !scroller) throw new Error("The table is missing");

	expect(table.offsetWidth).toBeLessThanOrEqual(scroller.clientWidth);
});
