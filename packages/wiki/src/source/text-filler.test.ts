/**
 * Tests for writing an app's numbers, names and tables into texts: each way of asking, how languages write
 * the answer, and what stays when there is none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

import { files } from "./files.js";
import { markdownTable, textFiller, unfilled } from "./text-filler.js";

const fill = textFiller({
	numbers: { house: { "max-people": 1200.456, share: 0.2, slower: 0.75, faster: 1.2 } },
	names: { en: { house: "House", inside: "cave" }, es: { house: "Casa", inside: "cueva" } },
	tables: { sizes: (language) => `sizes in ${language}` },
	formats: { money: (value, language) => `$ ${value.toLocaleString(language)}` },
});

test.each([
	["{{house.max-people}}", "1,200.46", "1200,46"],
	["{{percent house.share}} of {{house.share}}", "20% of 0.2", "20% of 0,2"],
	["{{loss house.slower}} and {{gain house.faster}}", "25% and 20%", "25% and 20%"],
	["{{name house}}", "House", "Casa"],
	["{{lower house}}, {{upper inside}}", "house, Cave", "casa, Cueva"],
	["{{table sizes}}", "sizes in en", "sizes in es"],
	["{{money house.max-people}}", "$ 1,200.456", "$ 1200,456"],
])("fills %s in each language", (text, english, spanish) => {
	expect(fill(text, "en")).toBe(english);
	expect(fill(text, "es")).toBe(spanish);
});

test.each([
	"{{house}}",
	"{{house.none.deeper}}",
	"{{constructor.length}}",
	"{{table none}}",
	"{{table toString}}",
	"{{euros house.share}}",
	"{{name none}}",
])("leaves %s, which nothing answers, and finds it", (text) => {
	expect(fill(text, "en")).toBe(text);
	expect(unfilled(`Some ${text}.`)).toEqual([text]);
});

test("a placeholder shown as code is not one to fill", () => {
	expect(unfilled("Write `{{path}}` or\n\n```md\n{{path}}\n```\n")).toEqual([]);
});

test.each([
	["`` a ` {{path}} ``", []],
	["```\n{{path}}\n````", []],
	["an open ` and {{path}}", ["{{path}}"]],
	["an open ``` then `code` and {{path}}", ["{{path}}"]],
	["`a` {{path}} `b`", ["{{path}}"]],
])("reads where the code of %j ends", (text, expected) => {
	expect(unfilled(text)).toEqual(expected);
});

test("takes linear time over a long run of backticks", () => {
	let start = performance.now();
	expect(unfilled(`${"`".repeat(100_000)}a{{path}}`)).toEqual(["{{path}}"]);
	expect(performance.now() - start).toBeLessThan(1000);
});

test("files are filled before they are read, their frontmatter included", async () => {
	let source = files(
		{ "/content/es/house.md": "---\ntitle: '{{name house}}'\n---\n\n{{house.share}}" },
		{ language: "en", translations: ["es"], fill },
	);
	expect(unwrap(await source.pages.find("house", "es"))).toMatchObject({
		title: "Casa",
		body: "0,2",
	});
});

test("writes a table, with a bar in a cell escaped and no table without rows", () => {
	expect(markdownTable(["Name", "Link"], [["a", "[[b|c]]"]])).toBe(
		"| Name | Link |\n| --- | --- |\n| a | [[b\\|c]] |",
	);
	expect(markdownTable(["Name"], [])).toBe("");
});
