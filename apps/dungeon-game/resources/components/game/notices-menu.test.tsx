/**
 * The window of the board in the street in every language: that every notice is there with its floor, that
 * nothing on it can be accepted, and what an empty board says.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import { LANGUAGES, translatorFor } from "~/app/services/play/language";

import type { NoticePaper } from "./notices-menu";

import { NoticesMenu } from "./notices-menu";

const PAPERS: NoticePaper[] = [
	{ id: "wanderer-7", floor: 4, title: "One", text: "First.", foe: "wolf" },
	{ id: "request-1", floor: 7, title: "Two", text: "Second.", foe: null },
];

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	test("shows every notice with its floor, and only the way out does something", async () => {
		let html = await renderToString(<NoticesMenu id="n" t={t} papers={PAPERS} hasRequests />);
		for (let { floor, text, title } of PAPERS) {
			expect(html).toContain(title);
			expect(html).toContain(text);
			expect(html).toContain(t("board.floor", { floor }));
		}
		expect(html).toContain(t("board.help"));
		let buttons = html.match(/<button[^>]*>/g) ?? [];
		expect(buttons.filter((tag) => tag.includes('name="intent"'))).toHaveLength(1);
		expect(buttons.at(-1)).toMatch(/value="back"/);
		expect(buttons.at(-1)).toMatch(/autofocus/);
	});

	test("says that there is nothing on a day with nothing", async () => {
		let html = await renderToString(<NoticesMenu id="n" t={t} papers={[]} hasRequests={false} />);
		expect(html).toContain(t("board.empty"));
		expect(html).not.toContain(t("board.help"));
	});
});
