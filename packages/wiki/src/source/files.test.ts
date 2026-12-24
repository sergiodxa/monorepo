/**
 * Tests for reading pages from bundled Markdown: which part of a path is the content folder, a
 * language or the address, and what is reported when a file cannot be read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test, vi } from "vitest";

import { files } from "./files.js";

const OPTIONS = { language: "en", translations: ["es"] };

/** Every page a record of paths becomes, as `language:slug`, in alphabetical order. */
async function addressesOf(paths: string[], options = OPTIONS): Promise<string[]> {
	let source = files(Object.fromEntries(paths.map((path) => [path, "Text."])), options);
	let found: string[] = [];
	for (let language of [options.language, ...options.translations]) {
		let list = unwrap(await source.pages.list({ language }));
		for (let item of list.items) {
			if (item.language === language) found.push(`${language}:${item.slug}`);
		}
	}
	return found.sort();
}

describe("files", () => {
	test("reads lazy files only when asked", async () => {
		let load = vi.fn(async () => "---\ntitle: Caves\n---\n\nDark.");
		let source = files({ "../../wiki/content/caves.md": load }, OPTIONS);
		expect(load).not.toHaveBeenCalled();

		expect(unwrap(await source.pages.find("caves", "en"))).toMatchObject({
			title: "Caves",
			body: "Dark.",
		});
	});

	test("reads eager files", async () => {
		let source = files({ "../../wiki/content/caves.md": "Dark." }, OPTIONS);

		expect(unwrap(await source.pages.find("caves", "en"))?.body).toBe("Dark.");
	});

	test.each([
		["the content folder at any depth", ["../../../a/content/enemies/rat.md"], ["en:enemies/rat"]],
		["a path from the project's root", ["/wiki/content/home.md"], ["en:home"]],
		[
			"a folder of another name",
			["./pages/home.md", "./pages/enemies/rat.md", "./pages/es/home.md"],
			["en:enemies/rat", "en:home", "es:home"],
		],
		["only translations", ["./pages/es/home.md", "./pages/es/rat.md"], ["es:home", "es:rat"]],
		[
			"a page folder also called content",
			["../wiki/content/content/a.md", "../wiki/content/b.md"],
			["en:b", "en:content/a"],
		],
		["no files", [], []],
	])("finds the root of %s", async (_, paths, expected) => {
		expect(await addressesOf(paths)).toEqual(expected);
	});

	test("reads a folder as a language only when it is configured", async () => {
		expect(
			await addressesOf([
				"../content/es/caves.md",
				"../content/pt/caves.md",
				"../content/en/lich.md",
				"../content/es.md",
				"../content/enemies/es/rat.md",
			]),
		).toEqual(["en:enemies/es/rat", "en:es", "en:lich", "en:pt/caves", "es:caves"]);
	});

	test("names every page that has to be corrected", async () => {
		let source = files(
			{
				"../content/a.md": "---\ntitle: 3\n---\n",
				"../content/es/b.md": "---\nspoiler: maybe\n---\n",
				"../content/c.md": "Fine.",
			},
			OPTIONS,
		);

		let result = await source.pages.find("c", "en");
		if (!isFailure(result)) throw new Error("The files loaded");
		expect(result.error.message).toContain('"a" (en)');
		expect(result.error.message).toContain('"b" (es)');
	});

	test("names a file that failed to load", async () => {
		let source = files(
			{ "../content/a.md": () => Promise.reject(new Error("missing chunk")) },
			OPTIONS,
		);

		let result = await source.pages.find("a", "en");
		if (!isFailure(result)) throw new Error("The files loaded");
		expect(result.error.message).toContain("../content/a.md");
		expect(result.error.message).toContain("missing chunk");
	});

	test("explains a glob missing its options", async () => {
		let source = files({ "../content/a.md": async () => ({ default: "Text." }) }, OPTIONS);

		let result = await source.pages.find("a", "en");
		if (!isFailure(result)) throw new Error("The files loaded");
		expect(result.error.message).toContain('import: "default"');
	});
});
