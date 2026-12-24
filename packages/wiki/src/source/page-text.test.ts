/**
 * Tests for what links and search read of a page: links inside any tag, and text with spoilers left out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Page } from "../types.js";

import { readPageText } from "./page-text.js";

/** A page holding the body, and any other field a case needs. */
function page(body: string, fields: Partial<Page> = {}): Page {
	return {
		slug: "page",
		language: "en",
		title: "Page",
		categories: [],
		aliases: [],
		spoiler: false,
		...fields,
		body,
	};
}

describe("readPageText links", () => {
	test.each([
		["[[Caves]] and [[Lich|the king]]", ["Caves", "Lich"]],
		["[[Caves#Depths]]", ["Caves#Depths"]],
		["| a |\n| - |\n| [[Caves\\|dark]] |", ["Caves"]],
		["<notice>\n[[Caves]]\n</notice>", ["Caves"]],
		['<spell-card level={2} note="a > b">[[Fire]]</spell-card>', ["Fire"]],
		["<spoiler>[[Lich]]</spoiler>", ["Lich"]],
		['Drops <item page="Iron sword" />.', ["Iron sword"]],
		['<cards pages={["Caves", "The king\'s hall"]} />', ["Caves", "The king's hall"]],
		['<map src="/a.png" alt="A" markers={[{ page: "Caves", x: 1, y: 2 }]} />', ["Caves"]],
		['<spoiler>\n<cards pages={["Lich"]} />\n</spoiler>', ["Lich"]],
		['<page-list category="Caves" />', []],
		['<infobox groups={[{ rows: [{ value: "[[Caves]]" }] }]} />', ["Caves"]],
		["`[[Caves]]`\n\n```md\n[[Lich]]\n```", []],
	])("finds those of %s", (body, expected) => {
		expect(readPageText(page(body)).links).toEqual(expected);
	});

	test("reads infobox values and the line above the text", () => {
		let { links } = readPageText(
			page("", {
				see: "[[Skeleton (disambiguation)]]",
				infobox: {
					groups: [
						{
							rows: [
								{ id: "found", label: "Found in", value: "[[Caves]]" },
								{ id: "life", label: "Life", value: 1 },
								{ id: "boss", label: "Boss", value: "[[Lich]]", spoiler: true },
							],
						},
					],
				},
			}),
		);

		expect(links).toEqual(["Skeleton (disambiguation)", "Caves", "Lich"]);
	});
});

describe("readPageText text", () => {
	test.each([
		["# Title\n\nSome **bold** [[Caves|dark caves]].", "Title Some bold dark caves."],
		["Before <spoiler>the king dies</spoiler> after.", "Before after."],
		["Before.\n\n<spoiler>\n\nOne.\n\nTwo.\n\n</spoiler>\n\nAfter.", "Before. After."],
		["A <spoiler>b <spoiler>c</spoiler> d</spoiler> e", "A e"],
		['A <Spoiler label="x > y">b</Spoiler> c', "A c"],
		["A <spoiler>never closed", "A"],
		["Write `<spoiler>` to hide text.", "Write <spoiler> to hide text."],
		["```html\n<spoiler>\n```\n\nVisible.", "Visible."],
		["- Step:\n\n    ```\n    <spoiler>\n\n    ```\n\nVisible.", "Step: Visible."],
		["Not a tag: \\<spoiler> here.", "Not a tag: <spoiler> here."],
		["Shown {/* <spoiler> */} always <!-- note -->.", "Shown always ."],
		['Drops <item page="Iron sword" />.', "Drops Iron sword."],
		["<notice>\nCareful.\n</notice>", "Careful."],
		["See <https://example.com/a>.", "See https://example.com/a."],
	])("reads %s", (body, expected) => {
		expect(readPageText(page(body)).text).toBe(expected);
	});

	test("a page that is a spoiler has none", () => {
		expect(readPageText(page("The king dies.", { spoiler: true })).text).toBe("");
	});
});
