/**
 * Holds the notice a support visitor reads on a refused page to the room it needs around it on
 * a phone, in a browser that lays it out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { createTranslator } from "@sdxc/i18n";
import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import en from "~/resources/locales/en";
import VisitRefused from "~/resources/views/visit-refused";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** English copy, built here because the app's translator also wires the server logger. */
const INTL = createTranslator({
	resources: { en },
	supportedLanguages: ["en"],
	fallbackLanguage: "en",
})("en").intl;

let mounted: RenderResult | undefined;

afterEach(async () => {
	mounted?.cleanup();
	mounted = undefined;
	await page.viewport(414, 896);
});

test("keeps the notice off both edges of a phone", async () => {
	await page.viewport(320, 640);
	mounted = render(<VisitRefused intl={INTL} person="ada@reader.example.com" />);
	let edges = mounted.container.getBoundingClientRect();
	let notice = mounted.container.querySelector("main > *")?.getBoundingClientRect();

	expect(notice?.left).toBeGreaterThanOrEqual(edges.left + 16);
	expect(notice?.right).toBeLessThanOrEqual(edges.right - 16);
});
