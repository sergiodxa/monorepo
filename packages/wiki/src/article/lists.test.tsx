/**
 * Renders pages whose tags list other pages, over a real source in memory: what each list shows and leaves
 * out, and that the source is asked once for everything a page needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { renderToString } from "@remix-run/component/server";
import { parseDocument } from "@sdxc/html/document";
import { failure, isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { ArticleContext } from "../contracts.js";
import type { InfoboxRow, Page } from "../types.js";

import { WikiContentError, WikiSourceError } from "../errors.js";

import { renderArticle } from "./render-article.js";
import { listedWiki, stubPage } from "./stub.js";

/** A page of a category, with the rows of its infobox. */
function enemy(slug: string, page: Partial<Page> = {}, rows: InfoboxRow[] = []): Page {
	return stubPage("", {
		slug,
		title: slug.charAt(0).toUpperCase() + slug.slice(1),
		categories: ["Enemies"],
		infobox: { groups: [{ rows }] },
		...page,
	});
}

const PAGES = [
	enemy("bat", { categories: ["Enemies", "Caves"], icon: "/bat.png" }, [
		{ id: "role", label: "Role", value: "[[Ghost|Scout]]" },
		{ id: "life", label: "Life", value: 1200.5 },
	]),
	enemy("ghost", { categories: ["Enemies", "Forest"] }, [
		{ id: "role", label: "Role", value: "**Chaser**" },
		{ id: "life", label: "Life", value: 20, spoiler: true },
	]),
	enemy("reaper", { spoiler: true, categories: ["Enemies", "Caves"] }),
	stubPage("", { slug: "-/category/Enemies", title: "Monsters" }),
	enemy("bat", { language: "es", title: "Murciélago", categories: ["Enemies", "Caves"] }, [
		{ id: "life", label: "Vida", value: 1200.5 },
	]),
	stubPage("", { slug: "-/category/Enemies", language: "es", title: "Enemigos" }),
];

/** Renders a page of the wiki, returning its parts parsed and what was asked of the source. */
async function show(
	body: string,
	overrides: Partial<ArticleContext> = {},
	page: Partial<Page> = {},
	pages = PAGES,
) {
	let { asked, context } = listedWiki(pages, overrides);
	let article = unwrap(await renderArticle(stubPage(body, page), context));
	return { asked, article, text: await dom(article.content), boxes: await dom(article.navBoxes) };
}

/** Renders nodes and parses them. */
async function dom(node: RemixNode) {
	return unwrap(parseDocument(await renderToString(<main>{node}</main>)));
}

/** The text of every cell, row by row. */
function cells(root: Awaited<ReturnType<typeof dom>>): string[][] {
	return Array.from(root.querySelectorAll("tr"), (row) =>
		Array.from(row.querySelectorAll("th, td"), (cell) => cell.textContent ?? ""),
	);
}

/** The message of the content error a text fails with. */
async function problem(body: string, page: Partial<Page> = {}): Promise<string> {
	let result = await renderArticle(stubPage(body, page), listedWiki(PAGES).context);
	if (!isFailure(result)) throw new Error("expected a failure");
	expect(result.error).toBeInstanceOf(WikiContentError);
	return result.error.message;
}

describe("page-list", () => {
	test("links the pages of a category with their icons, spoilers left out", async () => {
		let { text } = await show('<page-list category="Enemies" />');
		let links = Array.from(text.querySelectorAll("li a"));

		expect(links.map((link) => [link.getAttribute("href"), link.textContent])).toEqual([
			["/wiki/bat", "Bat"],
			["/wiki/ghost", "Ghost"],
		]);
		expect(text.querySelector("li img")?.getAttribute("src")).toBe("/bat.png");
	});

	test("lists the pages in every category it names", async () => {
		let { text } = await show('<page-list category={["Enemies", "Forest"]} />');
		expect(Array.from(text.querySelectorAll("li"), (item) => item.textContent)).toEqual(["Ghost"]);
	});

	test("shows infobox rows as columns headed by their labels, leaving spoilers blank", async () => {
		let { text } = await show('<page-list category="Enemies" columns={["role", "life"]} />');

		expect(cells(text)).toEqual([
			["Monsters", "Role", "Life"],
			["Bat", "Scout", "1,200.5"],
			["Ghost", "Chaser", ""],
		]);
		expect(text.querySelector("td a")?.getAttribute("href")).toBe("/wiki/ghost");
		expect(text.querySelector("td strong")?.textContent).toBe("Chaser");
	});

	test("heads the columns and writes the numbers in the reader's language", async () => {
		let { text } = await show(
			'<page-list category="Enemies" columns={["life", "role"]} />',
			{ language: "es" },
			{ language: "es" },
		);

		expect(cells(text)).toEqual([
			["Enemigos", "Vida", "Role"],
			["Ghost", "", "Chaser"],
			["Murciélago", "1200,5", ""],
		]);
		let ghost = Array.from(text.querySelectorAll("a")).find((a) => a.textContent === "Ghost");
		expect(ghost?.getAttribute("lang")).toBe("en");
		expect(ghost?.getAttribute("href")).toBe("/wiki/es/ghost");
	});

	test("leaves out of a table the pages with none of its columns", async () => {
		let guide = stubPage("", { slug: "guide", title: "Guide", categories: ["Enemies"] });
		let { text } = await show('<page-list category="Enemies" columns={["role"]} />', {}, {}, [
			...PAGES,
			guide,
		]);
		expect(cells(text).map(([name]) => name)).toEqual(["Monsters", "Bat", "Ghost"]);

		let links = await show('<page-list category="Enemies" />', {}, {}, [...PAGES, guide]);
		expect(links.text.querySelectorAll("li")).toHaveLength(3);
	});

	test("leaves out a column no page has, and the value of another page that is invalid", async () => {
		let broken = enemy("slime", { categories: ["Slimes"] }, [
			{ id: "role", label: "Role", value: '<item name="Wrong" />' },
		]);
		let { text } = await show('<page-list category="Slimes" columns={["role", "rol"]} />', {}, {}, [
			broken,
		]);
		expect(cells(text)).toEqual([
			["Slimes", "Role"],
			["Slime", ""],
		]);
	});

	test("says that a category has no pages", async () => {
		let { text } = await show('<page-list category="Bosses" />');
		expect(text.querySelector("main")?.textContent).not.toBe("");
		expect(text.querySelector("ul, table")).toBeNull();
	});

	test("follows a list past its first part, up to 500 pages", async () => {
		let pages = Array.from({ length: 620 }, (_, index) => enemy(`e${index}`));
		let { asked, text } = await show('<page-list category="Enemies" />', {}, {}, pages);
		expect(text.querySelectorAll("li")).toHaveLength(500);
		expect(asked).toHaveLength(5);
	});

	test("asks equal questions once, whatever tags and order they come from", async () => {
		let { asked } = await show(
			[
				'<page-list category="Enemies" />',
				'<page-list category="Enemies" columns={["life"]} />',
				'<page-list category={["Caves", "Enemies"]} />',
				'<nav-box category="Enemies" groups={["Caves"]} />',
			].join("\n\n"),
		);
		expect(asked).toHaveLength(2);
	});

	test("refuses to list no category, and to stand where only a line fits", async () => {
		expect(await problem("<page-list category={[]} />")).toContain("Name a category");
		expect(await problem('See <page-list category="Enemies" /> here.')).toContain("stands alone");
		let value = '<page-list category="Enemies" />';
		let infobox = { groups: [{ rows: [{ id: "a", label: "A", value }] }] };
		expect(await problem("", { infobox })).toMatch(/<page-list>.*infobox value/);
	});

	test("reports a source that fails", async () => {
		let { context } = listedWiki(PAGES);
		let down = async () => failure(new WikiSourceError("Down"));
		let source = { ...context.source, categories: { ...context.source.categories, pages: down } };
		let result = await renderArticle(stubPage('<page-list category="Enemies" />'), {
			...context,
			source,
		});
		expect(isFailure(result) && result.error).toBeInstanceOf(WikiSourceError);
	});
});

describe("nav-box", () => {
	test("gives a row to each group, with the page being read marked", async () => {
		let { text } = await show(
			'<nav-box category="Enemies" groups={["Caves", "Forest", "Ruins"]} />',
			{},
			{ slug: "bat" },
		);
		let nav = text.querySelector("nav");

		expect(nav?.querySelector("p a")?.textContent).toBe("Monsters");
		expect(nav?.querySelector("p a")?.getAttribute("href")).toBe("/wiki/-/category/Enemies");
		expect(Array.from(nav!.querySelectorAll("ul"), (list) => list.textContent)).toEqual([
			"Bat",
			"Ghost",
		]);
		expect(nav?.querySelector("[aria-current=page]")?.textContent).toBe("Bat");
	});

	test("takes its own title and shows every page in one row without groups", async () => {
		let { text } = await show('<nav-box title="Who lives here" category="Enemies" />');
		expect(text.querySelector("nav p")?.textContent).toBe("Who lives here");
		expect(text.querySelectorAll("nav li")).toHaveLength(2);
	});

	test("ends the pages of its category, once and only where the text has none", async () => {
		let navBoxes = { Enemies: { groups: ["Caves", "Forest"] }, Items: {} };
		let page = { slug: "bat", categories: ["Enemies"] };

		let ended = await show("Plain.", { navBoxes }, page);
		expect(ended.boxes.querySelectorAll("nav")).toHaveLength(1);
		expect(ended.boxes.querySelectorAll("nav li")).toHaveLength(2);

		let placed = await show('<nav-box category="Enemies" />', { navBoxes }, page);
		expect(placed.article.navBoxes).toBeNull();
		expect(placed.text.querySelectorAll("nav")).toHaveLength(1);

		let other = await show("Plain.", { navBoxes }, { categories: ["Quests"] });
		expect(other.article.navBoxes).toBeNull();
	});

	test("is left out when it would lead nowhere else", async () => {
		let pages = [enemy("bat")];
		let page = { slug: "bat", categories: ["Enemies"] };
		let { article } = await show("", { navBoxes: { Enemies: {} } }, page, pages);
		expect(article.navBoxes).toBeNull();
	});
});

describe("sound", () => {
	test("labels a player that downloads nothing until it is played", async () => {
		let { text } = await show('<sound src="/howl.mp3" title="Howl" />');
		let audio = text.querySelector("p audio");
		expect(audio?.getAttribute("preload")).toBe("none");
		expect(audio?.hasAttribute("controls")).toBe(true);
		let label = audio?.getAttribute("aria-labelledby");
		expect(text.querySelector(`[id="${label}"]`)?.textContent).toBe("Howl");
	});

	test("keeps only the title of an address a page may not name", async () => {
		let { text } = await show('Hear <sound src="javascript:alert(1)" title="Howl" /> now.');
		expect(text.querySelector("audio")).toBeNull();
		expect(text.querySelector("p")?.textContent).toBe("Hear Howl now.");
	});
});

describe("sortable", () => {
	test("marks the tables inside it, which stay where they were written", async () => {
		let { text } = await show(
			[
				"<sortable>\n\n| A | B |\n| - | - |\n| 1 | 2 |\n\n</sortable>",
				'<sortable>\n\n<page-list category="Enemies" columns={["life"]} />\n\n</sortable>',
			].join("\n\n"),
		);
		let tables = Array.from(text.querySelectorAll("main > table"));
		expect(tables.map((table) => table.getAttribute("data-wiki-sortable"))).toEqual([
			"Sort by {column}",
			"Sort by {column}",
		]);
	});

	test("refuses what cannot be sorted", async () => {
		expect(await problem("<sortable>\n\nText.\n\n</sortable>")).toContain("only a table");
		expect(
			await problem('<sortable>\n\n<page-list category="Enemies" />\n\n</sortable>'),
		).toContain("only a table");
	});
});

describe("map", () => {
	const MAP = [
		'<map src="/caves.png" alt="The caves" markers={[',
		'{ page: "Bat", x: 10, y: 20 },',
		'{ page: "Reaper", x: 30, y: 30 },',
		'{ page: "Dragon", x: 90, y: 80 },',
		"]} />",
	].join(" ");

	test("links each marker to its page, marks a missing one and hides a spoiler", async () => {
		let { text } = await show(MAP);
		let markers = Array.from(text.querySelectorAll("a[data-wiki-marker]"));

		expect(markers.map((marker) => marker.getAttribute("href"))).toEqual([
			"/wiki/bat",
			"/wiki/dragon",
		]);
		expect(markers[0]!.getAttribute("aria-label")).toBe("Bat");
		expect(markers[1]!.getAttribute("aria-label")).toMatch(/^Dragon \(.+\)$/);
		expect(markers[1]!.getAttribute("rel")).toBe("nofollow");
		expect(text.querySelector("main")?.textContent).not.toContain("Reaper");
		expect(text.querySelector("img")?.getAttribute("alt")).toBe("The caves");
	});

	test("shows nothing for a picture a page may not name", async () => {
		let { text } = await show('<map src="javascript:alert(1)" alt="Caves" />');
		expect(text.querySelector("figure")).toBeNull();
	});

	test("refuses a marker outside the picture and a map without a description", async () => {
		expect(
			await problem('<map src="/a.png" alt="A" markers={[{ page: "Bat", x: 101, y: 0 }]} />'),
		).toContain("percent");
		expect(await problem('<map src="/a.png" />')).toContain("line 1");
	});
});
