/**
 * Tests for reading a page from Markdown: its frontmatter fields, the defaults of a page that sets
 * none, and messages that name the page and field an author has to correct.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { WikiContentError } from "../errors.js";

import { parsePage } from "./parse-page.js";

const SKELETON = { slug: "enemies/skeleton", language: "en" };

/** Wraps lines in a frontmatter block, with a body after it. */
function withFrontmatter(...lines: string[]): string {
	return ["---", ...lines, "---", "", "The body."].join("\n");
}

/** The message of a page that has to fail. */
function messageOf(text: string): string {
	let result = parsePage(text, SKELETON);
	if (!isFailure(result)) throw new Error("The page parsed");
	expect(result.error).toBeInstanceOf(WikiContentError);
	return result.error.message;
}

describe("parsePage", () => {
	test("reads every field", () => {
		let page = unwrap(
			parsePage(
				withFrontmatter(
					"title: Skeleton",
					"categories: [Enemies, Caves]",
					"aliases: [skeletons]",
					"template: boss",
					"sort: skeleton",
					"icon: /images/icon.png",
					"spoiler: true",
					"disambiguation: true",
					'see: "[[Skeleton (disambiguation)]]"',
					"updatedAt: 2026-12-01",
					"infobox:",
					"  images:",
					"    - { src: /images/skeleton.png, alt: A skeleton, caption: At rest }",
					"  groups:",
					"    - title: Combat",
					"      collapsed: true",
					"      spoiler: true",
					"      rows:",
					"        - { id: life, label: Life, value: 1, spoiler: true }",
				),
				SKELETON,
			),
		);

		expect(page).toEqual({
			slug: "enemies/skeleton",
			language: "en",
			title: "Skeleton",
			body: "The body.",
			categories: ["Enemies", "Caves"],
			aliases: ["skeletons"],
			template: "boss",
			sort: "skeleton",
			icon: "/images/icon.png",
			spoiler: true,
			disambiguation: true,
			see: "[[Skeleton (disambiguation)]]",
			updatedAt: new Date("2026-12-01"),
			infobox: {
				images: [{ src: "/images/skeleton.png", alt: "A skeleton", caption: "At rest" }],
				groups: [
					{
						title: "Combat",
						collapsed: true,
						spoiler: true,
						rows: [{ id: "life", label: "Life", value: 1, spoiler: true }],
					},
				],
			},
		});
	});

	test("a page with no frontmatter takes its title from the slug", () => {
		expect(unwrap(parsePage("Just text.", SKELETON))).toEqual({
			slug: "enemies/skeleton",
			language: "en",
			title: "skeleton",
			body: "Just text.",
			categories: [],
			aliases: [],
			spoiler: false,
		});
	});

	test("a page opening with a thematic break keeps it", () => {
		let text = "---\n\nA line, then another.\n\n---\n\nMore.";

		expect(unwrap(parsePage(text, SKELETON)).body).toBe(text);
	});

	test("reads files saved with a byte order mark and Windows line ends", () => {
		let page = unwrap(parsePage("\uFEFF---\r\ntitle: Skeleton\r\n---\r\n\r\nBones.", SKELETON));

		expect(page).toMatchObject({ title: "Skeleton", body: "Bones." });
	});

	test("a row with no id takes one from its label", () => {
		let page = unwrap(
			parsePage(
				withFrontmatter(
					"infobox:",
					"  groups:",
					"    - rows:",
					'        - { label: Found in, value: "[[Caves]]" }',
					"        - { label: 体力, value: 3 }",
				),
				SKELETON,
			),
		);

		expect(page.infobox?.groups[0]?.rows.map((row) => row.id)).toEqual(["found-in", "体力"]);
	});

	test("an infobox may hold only images", () => {
		let page = unwrap(
			parsePage(withFrontmatter("infobox:", "  images: [{ src: /a.png }]"), SKELETON),
		);

		expect(page.infobox).toEqual({ images: [{ src: "/a.png" }], groups: [] });
	});

	test.each([
		["title: 3", "title: expected string"],
		["categories: Enemies", "categories: expected array"],
		["spolier: true", "spolier: unknown key"],
		["updatedAt: soon", "updatedAt: expected date"],
		[
			"infobox: { groups: [{ rows: [{ label: Life, value: true }] }] }",
			"infobox.groups[0].rows[0].value: expected string or number",
		],
		[
			"infobox: { groups: [{ collapsed: true, rows: [] }] }",
			"infobox.groups[0]: a collapsed group needs a title",
		],
	])("names the page and the field of %s", (line, expected) => {
		let message = messageOf(withFrontmatter(line));

		expect(message).toContain('"enemies/skeleton" (en)');
		expect(message).toContain(expected);
	});

	test("names every field to correct", () => {
		let message = messageOf(withFrontmatter("title: 3", "aliases: 4"));

		expect(message).toContain("title:");
		expect(message).toContain("aliases:");
	});

	test("names the line of frontmatter that is not YAML", () => {
		expect(messageOf(withFrontmatter("title: Skeleton", "aliases: [a"))).toMatch(/line \d+/);
	});
});
