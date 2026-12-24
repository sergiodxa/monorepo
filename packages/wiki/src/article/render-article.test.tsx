/**
 * Renders pages on the server and reads the HTML a visitor receives: links and the one lookup that
 * resolves them, each tag, the infobox, what is said about the page, and what survives from a page
 * written to do harm.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { renderToString } from "@remix-run/component/server";
import * as s from "@remix-run/data-schema";
import { parseDocument } from "@sdxc/html/document";
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { ArticleContext } from "../contracts.js";
import type { Page } from "../types.js";

import { WikiContentError, WikiSourceError } from "../errors.js";

import { renderArticle } from "./render-article.js";
import { brokenSource, stubPage, stubWiki } from "./stub.js";

/** Renders one part of an article and parses it. */
async function dom(node: RemixNode) {
	return unwrap(parseDocument(await renderToString(<main>{node}</main>)));
}

/** Renders a page's text, returning what a test reads from it. */
async function content(
	body: string,
	overrides: Partial<ArticleContext> = {},
	page: Partial<Page> = {},
) {
	let { context, lookups } = stubWiki(overrides);
	let article = unwrap(await renderArticle(stubPage(body, page), context));
	let html = await renderToString(<main>{article.content}</main>);
	return { article, html, lookups, document: unwrap(parseDocument(html)) };
}

/** The message of the content error a page fails with. */
async function problem(body: string, page: Partial<Page> = {}): Promise<string> {
	let result = await renderArticle(stubPage(body, page), stubWiki().context);
	if (!isFailure(result)) throw new Error("expected a failure");
	expect(result.error).toBeInstanceOf(WikiContentError);
	return result.error.message;
}

describe("wiki links", () => {
	test("resolves the links of the whole page with one lookup", async () => {
		let { lookups } = await content(
			[
				'[[Caves]] <item page="Iron sword" /> <spoiler>[[Trap]]</spoiler> [[Caves|again]]',
				'<infobox groups={[{ rows: [{ label: "Found in", value: "[[cavern]]" }] }]} />',
			].join("\n\n"),
			{},
			{
				see: "[[Skeleton (disambiguation)]]",
				infobox: { groups: [{ rows: [{ id: "a", label: "A", value: "[[Forest]]" }] }] },
			},
		);

		expect(lookups).toHaveLength(1);
		expect(new Set(lookups[0])).toEqual(
			new Set(["Caves", "Forest", "Iron sword", "Skeleton (disambiguation)", "Trap", "cavern"]),
		);
	});

	test("asks nothing for a page with no links", async () => {
		expect((await content("Plain.")).lookups).toEqual([]);
	});

	test("links by title, alias or address, showing the label", async () => {
		let { document } = await content("[[Caves]] [[cavern|the caves]] [[items/iron-sword]]");
		let links = Array.from(document.querySelectorAll("a"));

		expect(links.map((link) => [link.getAttribute("href"), link.textContent])).toEqual([
			["/wiki/caves", "Caves"],
			["/wiki/caves", "the caves"],
			["/wiki/items/iron-sword", "items/iron-sword"],
		]);
	});

	test("marks a link to a missing page and says so", async () => {
		let { document } = await content("[[Dark Forest]]");
		let link = document.querySelector("a");

		expect(link?.getAttribute("data-wiki-link")).toBe("missing");
		expect(link?.getAttribute("href")).toBe("/wiki/dark-forest");
		expect(link?.textContent).toBe("Dark Forest (This page does not exist yet)");
	});

	test("points into the interface's language, translated or not", async () => {
		let { document } = await content(
			"[[Cuevas]] [[Iron sword]]",
			{ language: "es" },
			{ language: "es" },
		);
		let links = Array.from(document.querySelectorAll("a"));

		expect(links.map((link) => link.getAttribute("href"))).toEqual([
			"/wiki/es/caves",
			"/wiki/es/items/iron-sword",
		]);
		expect(links.map((link) => link.getAttribute("data-wiki-link"))).toEqual(["page", "page"]);
	});

	test("keeps a missing page's address inside the wiki", async () => {
		let { document } = await content("[[//evil.com/../x]]");
		expect(document.querySelector("a")?.getAttribute("href")).toBe("/wiki/evil.com/x");
	});

	test("returns the source's error", async () => {
		let { context } = stubWiki({ source: brokenSource() });
		let result = await renderArticle(stubPage("[[Caves]]"), context);

		if (!isFailure(result)) throw new Error("expected a failure");
		expect(result.error).toBeInstanceOf(WikiSourceError);
	});
});

describe("tags", () => {
	test("item links the page's title beside its icon", async () => {
		let { document } = await content('Drops <item page="Iron sword" />.');

		expect(document.querySelector("p a")?.textContent).toBe("Iron sword");
		expect(document.querySelector("p img")?.getAttribute("src")).toBe("/icons/sword.png");
		expect(document.querySelector("p img")?.getAttribute("alt")).toBe("");
	});

	test("item alone on a line is a paragraph, also inside a tag", async () => {
		let { document } = await content(
			'<item page="Caves" label="Home" />\n\n<notice>\n<item page="Caves" />\n</notice>',
		);

		expect(document.querySelector("p > [data-wiki-item]")?.textContent).toBe("Home");
		expect(document.querySelector("aside p > [data-wiki-item]")?.textContent).toBe("Caves");
	});

	test("spoiler hides text in a sentence without naming it", async () => {
		let { document } = await content("The king <spoiler>**falls** [[Caves]]</spoiler>.");
		let input = document.querySelector("p label > input");

		expect(input?.getAttribute("type")).toBe("checkbox");
		expect(input?.hasAttribute("checked")).toBe(false);
		expect(input?.getAttribute("aria-label")).toBe("Show spoiler");
		expect(document.querySelector("p label strong")?.textContent).toBe("falls");
	});

	test("spoiler hides blocks in a closed section", async () => {
		let { document } = await content('<spoiler title="Ending">\n## End\n\n- one\n</spoiler>');

		expect(document.querySelector("details")?.hasAttribute("open")).toBe(false);
		expect(document.querySelector("summary")?.textContent).toBe("Spoiler: Ending");
		expect(document.querySelector("details li")?.textContent).toBe("one");
	});

	test("one cover serves a spoiler inside another", async () => {
		let { document } = await content(
			"<spoiler>a <spoiler>b</spoiler></spoiler> <spoiler>c</spoiler>",
		);
		expect(document.querySelectorAll("label")).toHaveLength(2);
	});

	test("covers a footnote written inside a spoiler", async () => {
		let { document } = await content(
			"Text[^a].\n\n<spoiler>\nHidden[^b].\n\n[^b]: He lives.\n</spoiler>\n\n[^a]: Known.",
		);

		expect(document.querySelector("#fn-a details")).toBeNull();
		expect(document.querySelector("#fn-b details")?.textContent).toContain("He lives.");
	});

	test("tabs open on the first and hold all of their content", async () => {
		let { document } = await content(
			'<tabs>\n<tab title="Easy">\nOne\n</tab>\n<tab title="Hard">\nTwo\n</tab>\n</tabs>',
		);
		let tabs = Array.from(document.querySelectorAll("details"));

		expect(tabs.map((tab) => tab.hasAttribute("open"))).toEqual([true, false]);
		expect(tabs.map((tab) => tab.querySelector("p")?.textContent)).toEqual(["One", "Two"]);
		expect(new Set(tabs.map((tab) => tab.getAttribute("name"))).size).toBe(1);
	});

	test("notice is titled by its kind, or by its own title", async () => {
		let { document } = await content(
			'<notice kind="warning">\nSoon.\n</notice>\n\n<notice title="v2">\nSoon.\n</notice>',
			{ language: "es" },
		);
		let titles = Array.from(document.querySelectorAll("[data-slot=callout-title]"));
		expect(titles.map((title) => title.textContent)).toEqual(["Advertencia", "v2"]);
	});

	test("collapsible starts closed", async () => {
		let { document } = await content('<collapsible title="Drops">\nBones\n</collapsible>');

		expect(document.querySelector("details")?.hasAttribute("open")).toBe(false);
		expect(document.querySelector("summary")?.textContent).toBe("Drops");
	});

	test("gallery captions its images and opens them larger", async () => {
		let { document } = await content(
			'<gallery>\n![At rest](/a.png "Resting")\n![Attacking](/b.png)\n</gallery>',
		);
		let images = Array.from(document.querySelectorAll("li img"));

		expect(images.map((image) => image.getAttribute("alt"))).toEqual(["At rest", "Attacking"]);
		expect(document.querySelector("li figcaption")?.textContent).toBe("Resting");
		let viewer = document.querySelector("dialog")?.getAttribute("id");
		expect(document.querySelector("li button")?.getAttribute("commandfor")).toBe(viewer);
	});

	test("infobox may be written over several lines", async () => {
		let { document } = await content(
			[
				"<infobox",
				'	title="Iron sword"',
				'	images={[{ src: "/sword.png" }]}',
				'	groups={[{ rows: [{ label: "Damage", value: 5 }] }]}',
				"/>",
			].join("\n"),
		);

		expect(document.querySelector("p aside")).toBeNull();
		expect(document.querySelector("aside dd")?.textContent).toBe("5");
		expect(document.querySelector("aside img")?.getAttribute("alt")).toBe("Iron sword");
	});

	test.each([
		["a tab outside tabs", '<tab title="A">\nx\n</tab>', "line 1 of its text"],
		["text among tabs", "Hi\n\n<tabs>\nx\n</tabs>", "holds only <tab> tags"],
		["text in a gallery", "<gallery>\nwords\n</gallery>", "holds only images"],
		["an infobox in a sentence", "See <infobox />.", "stands alone"],
		["a misspelled attribute", '<notice tilte="x">\ny\n</notice>', "<notice>"],
		["a missing attribute", "<collapsible>\ny\n</collapsible>", "<collapsible>"],
		["a tag never closed", "ok\n\n<spoiler>\ny", "line 3 of its text"],
		["a variable", "<notice title={$x}>\ny\n</notice>", "$variable"],
	])("reports %s", async (_, body, message) => {
		let reported = await problem(body);
		expect(reported).toContain("skeleton (en)");
		expect(reported).toContain(message);
	});
});

describe("an app's tags", () => {
	function Card({ props }: Handle<{ name?: string; children?: RemixNode }>) {
		return () => <b data-card={props.name}>{props.children}</b>;
	}

	test("add to the package's", async () => {
		let tags = {
			card: { content: "none", attributes: s.object({ name: s.string() }), component: Card },
		} satisfies ArticleContext["tags"];
		let { document } = await content('A <card name="fire" /> <spoiler>b</spoiler>', { tags });

		expect(document.querySelector("b")?.getAttribute("data-card")).toBe("fire");
		expect(document.querySelectorAll("label")).toHaveLength(1);
	});

	test("replace the package's tag of the same name, attributes and all", async () => {
		let attributes = s.object({ name: s.string() });
		let tags = {
			item: { content: "none", attributes, component: Card },
			gallery: { component: Card },
		} satisfies ArticleContext["tags"];
		let { document, lookups } = await content(
			'<item name="fire" />\n\n<gallery>\nwords\n</gallery>',
			{ tags },
		);

		expect(lookups).toEqual([]);
		expect(document.querySelector("b")?.getAttribute("data-card")).toBe("fire");
		expect(document.querySelector("b p")?.textContent).toBe("words");
	});

	test("take no attributes without a schema", async () => {
		let { context } = stubWiki({ tags: { card: { component: Card } } });
		let result = await renderArticle(
			stubPage('<card innerHTML="<script>alert(1)</script>">\nx\n</card>'),
			context,
		);
		expect(isFailure(result)).toBe(true);
	});
});

describe("infobox", () => {
	/** Renders a page's own infobox. */
	async function infobox(box: Page["infobox"], overrides: Partial<ArticleContext> = {}) {
		let { context } = stubWiki(overrides);
		let article = unwrap(await renderArticle(stubPage("Text.", { infobox: box }), context));
		return await dom(article.infobox);
	}

	test("is null for a page without one", async () => {
		expect((await content("Text.")).article.infobox).toBeNull();
	});

	test("draws inline Markdown, links and tags in its values", async () => {
		let document = await infobox({
			groups: [
				{
					rows: [
						{ id: "found", label: "Found in", value: '**[[Caves]]**, <item page="Iron sword" />' },
						{ id: "life", label: "Life", value: "- 5" },
						{ id: "order", label: "Order", value: "1." },
						{ id: "box", label: "Box", value: "<gallery>" },
					],
				},
			],
		});
		let values = Array.from(document.querySelectorAll("dd"));

		expect(document.querySelector("aside > p")?.textContent).toBe("Skeleton");
		expect(document.querySelector("dd strong a")?.getAttribute("href")).toBe("/wiki/caves");
		expect(values.map((value) => value.textContent)).toEqual([
			"Caves, Iron sword",
			"- 5",
			"1.",
			"<gallery>",
		]);
	});

	test("prints numbers in the page's language", async () => {
		let { context } = stubWiki({ language: "es" });
		let box = { groups: [{ rows: [{ id: "a", label: "A", value: 12345.5 }] }] };
		let page = stubPage("x", { infobox: box, language: "es" });
		let document = await dom(unwrap(await renderArticle(page, context)).infobox);

		expect(document.querySelector("dd")?.textContent).toBe("12.345,5");
	});

	test("shows several images by their captions", async () => {
		let document = await infobox({
			images: [
				{ src: "/a.png", caption: "At rest" },
				{ src: "javascript:alert(1)", caption: "Bad" },
				{ src: "/b.png", alt: "Swinging", caption: "Attacking" },
			],
			groups: [],
		});
		let titles = Array.from(document.querySelectorAll("summary"));
		let images = Array.from(document.querySelectorAll("img"));

		expect(titles.map((title) => title.textContent)).toEqual(["At rest", "Attacking"]);
		expect(images.map((image) => image.getAttribute("alt"))).toEqual(["At rest", "Swinging"]);
		expect(document.querySelector("[role=group]")?.getAttribute("aria-label")).toBe("Images");
	});

	test("collapses and covers groups and rows", async () => {
		let rows = [{ id: "a", label: "A", value: "x" }];
		let document = await infobox({
			groups: [
				{ title: "Combat", collapsed: true, rows },
				{ collapsed: true, rows },
				{ title: "Fate", spoiler: true, rows },
				{ rows: [{ id: "b", label: "Killer", value: "The king", spoiler: true }] },
			],
		});
		let sections = Array.from(document.querySelectorAll("details"));

		expect(sections.map((section) => section.querySelector("summary")?.textContent)).toEqual([
			"Combat",
			"Spoiler: Fate",
		]);
		expect(sections.map((section) => section.hasAttribute("data-wiki-spoiler"))).toEqual([
			false,
			true,
		]);
		expect(document.querySelectorAll("dd label")).toHaveLength(1);
		expect(document.querySelector("dd label span")?.textContent).toBe("The king");
	});

	test("reports the value that cannot be read", async () => {
		let box = { groups: [{ rows: [{ id: "a", label: "A", value: "<spoiler>x" }] }] };
		expect(await problem("ok", { infobox: box })).toContain('"<spoiler>x"');
	});
});

describe("the other uses line", () => {
	test("draws inline Markdown after its label", async () => {
		let page = stubPage("x", { see: "[[Caves|Caves (place)]]" });
		let article = unwrap(await renderArticle(page, stubWiki().context));
		let document = await dom(article.see);

		expect(document.querySelector("[role=note]")?.textContent).toBe("Other uses: Caves (place)");
	});

	test("is null for a page without one", async () => {
		expect((await content("x")).article.see).toBeNull();
	});
});

describe("contents and description", () => {
	test("nests headings, whose ids match the text's", async () => {
		let { article, document } = await content(
			"## Combat\n\n### With [[Caves|the caves]]\n\n## Combat\n\n## Own {% #mine %}",
		);

		expect(article.contents).toEqual([
			{
				id: "combat",
				text: "Combat",
				children: [{ id: "with-the-caves", text: "With the caves", children: [] }],
			},
			{ id: "combat-1", text: "Combat", children: [] },
			{ id: "mine", text: "Own", children: [] },
		]);
		expect(document.querySelector("h3#with-the-caves")).not.toBeNull();
		expect(document.querySelector("h2#combat-1")).not.toBeNull();
	});

	test("leaves spoilers out of titles, ids and the list", async () => {
		let { article, document } = await content(
			[
				"## The death of <spoiler>the king</spoiler>",
				"## <spoiler>He lives</spoiler>",
				"<spoiler>\n## Hidden\n</spoiler>",
				"## End",
			].join("\n\n"),
		);

		expect(article.contents.map((entry) => [entry.id, entry.text])).toEqual([
			["the-death-of", "The death of"],
			["spoiler", "Spoiler"],
			["end", "End"],
		]);
		expect(document.querySelector("h2#the-death-of label")).not.toBeNull();
	});

	test("lists headings inside other tags", async () => {
		let { article } = await content('<collapsible title="More">\n## Drops\n</collapsible>');
		expect(article.contents.map((entry) => entry.text)).toEqual(["Drops"]);
	});

	test("describes the page with its first paragraph, spoilers left out", async () => {
		let { article } = await content(
			[
				"## Title",
				"<spoiler>He was the king.</spoiler>",
				'The *first* enemy\nof the [[Caves|dark caves]], killed by <spoiler>Ana</spoiler>. Drops <item page="Iron sword" />.',
			].join("\n\n"),
		);
		expect(article.description).toBe(
			"The first enemy of the dark caves, killed by. Drops Iron sword.",
		);
	});

	test("describes nothing for a page with no paragraph", async () => {
		expect((await content("## Title")).article.description).toBe("");
	});
});

describe("a page shown untranslated", () => {
	test("marks its infobox with its own language, and links into the interface's", async () => {
		let infobox = { groups: [{ rows: [{ id: "place", label: "Found in", value: "[[Caves]]" }] }] };
		let { article } = await content("x", { language: "es" }, { infobox });
		let document = await dom(article.infobox);

		expect(document.querySelector("[data-wiki-infobox]")?.getAttribute("lang")).toBe("en");
		expect(document.querySelector("a")?.getAttribute("href")).toBe("/wiki/es/caves");
	});
});

describe("hostile pages", () => {
	test.each([
		["a script", "<script>alert(1)</script>"],
		["an image with a handler", "<img src=x onerror=alert(1)>"],
		["an svg", "<svg onload=alert(1)><a href='javascript:alert(1)'>x</a></svg>"],
		["a frame", '<iframe src="https://evil.com"></iframe>'],
		["a style", "<style>body { display: none }</style>"],
		["a form", '<form action="https://evil.com"><input name="password"></form>'],
		["a base", '<base href="https://evil.com">'],
		["markup in a wiki link", "[[<img src=x onerror=alert(1)>|<script>alert(1)</script>]]"],
		["markup in a heading", "## <img src=x onerror=alert(1)>"],
		["markup in a code title", '```js {% title="<script>alert(1)</script>" %}\nx\n```'],
		[
			"markup in a tag's title",
			'<collapsible title="<script>alert(1)</script>">\nx\n</collapsible>',
		],
	])("shows %s as text", async (_, body) => {
		let { document } = await content(body);
		let found = document.querySelectorAll(
			"script, main style, img, iframe, form, base, svg:not([data-slot=icon]), input, [onerror], [onload]",
		);
		expect(Array.from(found).map((element) => element.localName)).toEqual([]);
	});

	test.each([
		"javascript:alert(1)",
		"JaVaScRiPt:alert(1)",
		"java&#x09;script:alert(1)",
		"&#x01;javascript:alert(1)",
		"vbscript:x",
		"data:text/html,%3Cscript%3Ealert(1)%3C/script%3E",
		"blob:https://evil.com/x",
		"file:///etc/passwd",
		"tel:123",
		"ftp://evil.com",
	])("drops %s from links and images", async (url) => {
		let { document } = await content(
			`[text](<${url}>) ![alt](<${url}>) [![deep](<${url}>)](<${url}>)\n\n[ref]\n\n[ref]: <${url}>`,
		);

		expect(document.querySelectorAll("a, img")).toHaveLength(0);
		expect(document.body.textContent).toContain("text alt deep");
	});

	test("drops an autolink of any other scheme", async () => {
		let { document } = await content("<javascript:alert(1)> <tel:123>");
		expect(document.querySelectorAll("a")).toHaveLength(0);
	});

	test.each([
		"https://example.com/a?b=c",
		"http://example.com",
		"mailto:ana@example.com",
		"/files/map.png",
		"../map.png",
		"#combat",
	])("keeps %s", async (url) => {
		let { document } = await content(`[text](${url}) ![alt](${url})`);
		expect(document.querySelector("a")?.getAttribute("href")).toBe(url);
		expect(document.querySelector("img")?.getAttribute("src")).toBe(url);
	});

	test("keeps the listed HTML and refuses attributes outside the list", async () => {
		let { document } = await content('H<sub>2</sub>O <abbr title="Hit points">HP</abbr>');
		expect(document.querySelector("sub")?.textContent).toBe("2");
		expect(document.querySelector("abbr")?.getAttribute("title")).toBe("Hit points");

		expect(await problem('<b onclick="alert(1)">x</b>')).toContain("onclick");
		expect(await problem('<span style="position:fixed">x</span>')).toContain("style");
	});

	test("draws no icon or gallery image with an unsafe URL", async () => {
		let { document } = await content(
			'<item page="Trap" />\n\n<gallery>\n![a](javascript:alert(1))\n</gallery>',
		);
		expect(document.querySelectorAll("img")).toHaveLength(0);
	});

	test("gives a heading no class", async () => {
		let { document } = await content("## Title {% .overlay #a %}");
		expect(document.querySelector("h2")?.getAttribute("class")).toBeFalsy();
	});

	test("refuses variables that would skip an attribute's checks", async () => {
		let body = '<infobox images={[{ src: "javascript:alert(1)" }]} title={$x} />';
		expect(await problem(body)).toContain("$variable");
		expect(await problem("<notice title={[{ a: $x }]}>\ny\n</notice>")).toContain("$variable");
	});
});
