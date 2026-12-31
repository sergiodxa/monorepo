/**
 * Checks small wikis, each with one mistake, and reads the report: every kind of problem, the ones a sound
 * wiki must not have, and how the command prints them and exits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { commands, createCLI } from "@sdxc/cli";
import { invoke } from "@sdxc/cli/test";
import { failure, isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { WikiOptions } from "../contracts.js";
import type { Page } from "../types.js";

import { stubPage } from "../article/stub.js";
import { WikiSourceError } from "../errors.js";
import { en, es } from "../localization/index.js";
import { files } from "../source/files.js";
import { fromPages } from "../source/from-pages.js";
import { banner } from "../theme/banner.js";
import { bestiary } from "../theme/bestiary.js";
import { classic } from "../theme/classic.js";
import { Wiki } from "../wiki.js";

import { checkCommand, checkHandler } from "./command.js";
import { checkTheme } from "./theme.js";

import type { WikiProblem, WikiProblemKind } from "./index.js";

import { checkWiki } from "./index.js";

/** A wiki of the pages given, with whatever else a test configures. */
function wikiOf(pages: Page[], options: Partial<WikiOptions> = {}): Wiki {
	return new Wiki({
		name: "Caves",
		base: "/wiki",
		language: en,
		source: fromPages(() => pages, { language: "en" }),
		render: () => new Response(),
		...options,
	});
}

/** A page by its address, titled as its last part. */
function page(slug: string, values: Partial<Page> = {}): Page {
	return stubPage("", { slug, title: slug.slice(slug.lastIndexOf("/") + 1), ...values });
}

/** Checks a wiki that can be read. */
async function check(wiki: Wiki, ids?: string[]): Promise<WikiProblem[]> {
	return unwrap(await checkWiki(wiki, { ids }));
}

/** The problems of a kind. */
async function only(kind: WikiProblemKind, wiki: Wiki, ids?: string[]): Promise<WikiProblem[]> {
	return (await check(wiki, ids)).filter((each) => each.kind === kind);
}

/** What the theme's files are reported for. */
async function themeMessages(files: Record<string, string>): Promise<string[]> {
	let found = await only("invalid-theme", wikiOf([], { theme: classic({}, files) }));
	return found.map((each) => each.message);
}

test("reports a placeholder nothing answered, once with every page it is in", async () => {
	let infobox = {
		groups: [{ rows: [{ id: "people", label: "People", value: "{{house.people}}" }] }],
	};
	let found = await only(
		"unfilled-text",
		wikiOf([
			stubPage("Holds {{house.people}}.", { slug: "house", title: "House" }),
			page("tower", { infobox }),
			stubPage("Write `{{house.people}}`.", { slug: "help", title: "Help" }),
		]),
	);
	expect(found).toMatchObject([
		{
			severity: "error",
			subject: "{{house.people}}",
			pages: [{ slug: "house" }, { slug: "tower" }],
		},
	]);
});

describe("a sound wiki", () => {
	test.each(Object.entries({ classic, banner, bestiary }))(
		"has no problems with the %s theme, whatever the accent",
		async (_name, look) => {
			let pages = [
				page("home", { body: "[[Bat]]", categories: [], color: "yellow" }),
				page("bat", { title: "Bat", categories: ["Enemies"], color: "#000080" }),
				page("-/category/Enemies", { title: "Monsters" }),
			];
			for (let accent of [undefined, "#ffff00", "#000000", "#e9b44c", "white"]) {
				let options = { theme: look({ accent }), menu: ["Bat"], navBoxes: { Enemies: {} } };
				expect(await check(wikiOf(pages, options), ["bat"])).toEqual([]);
			}
		},
	);
});

describe("pages", () => {
	test("reports a link by name once, with every page that has it", async () => {
		let wiki = wikiOf([
			page("a", { body: "[[Dragon]] and [[dragon|it]]" }),
			page("b", { see: "[[Dragon]]", body: '<item page="Bat" />' }),
			page("Bat", {
				body: '<map src="/a.png" alt="A" markers={[{ page: "Cave", x: 1, y: 1 }]} />',
			}),
		]);
		expect(await only("broken-link", wiki)).toEqual([
			{
				kind: "broken-link",
				severity: "warning",
				message: '"Dragon" has no page',
				subject: "Dragon",
				pages: [
					{ slug: "a", language: "en" },
					{ slug: "b", language: "en" },
				],
			},
			expect.objectContaining({ subject: "Cave", pages: [{ slug: "Bat", language: "en" }] }),
		]);
	});

	test("reports invalid tags with their line, and keeps checking the other pages", async () => {
		let wiki = wikiOf([
			page("a", { body: 'Text.\n\n<notice kind="no">x</notice>' }),
			page("b", { body: "[[Nope]]" }),
		]);
		let problems = await check(wiki);
		expect(problems.map((each) => [each.kind, each.severity])).toEqual([
			["invalid-page", "error"],
			["broken-link", "warning"],
		]);
		expect(problems[0]!.message).toContain("line 3");
		expect(problems[0]!.pages).toEqual([{ slug: "a", language: "en" }]);
	});

	test("reports every file with invalid frontmatter, and the theme all the same", async () => {
		let source = files(
			{ "a.md": "---\nspoilr: true\n---\n", "b.md": "---\ntitle: [\n---\n", "c.md": "Fine." },
			{ language: "en" },
		);
		let theme = classic({}, { "article.liquid": "{{ page.titel }}" });
		let problems = await check(wikiOf([], { source, theme }));
		let subjects = new Set(problems.map((each) => each.subject));
		expect(subjects).toEqual(new Set(["a", "article.liquid", "b"]));
	});

	test("reports names the wiki uses for something else", async () => {
		let wiki = wikiOf(
			[
				page("es/bat"),
				page("ES/ghost"),
				page("-/search"),
				page("-/category/Enemies"),
				page("espresso", { categories: ["Enemies"] }),
			],
			{ translations: [es] },
		);
		let found = await only("reserved-name", wiki);
		expect(found.map((each) => each.subject)).toEqual(["es/bat", "ES/ghost", "-/search"]);
	});

	test("reports a language the wiki is not configured with", async () => {
		let [found] = await only("unknown-language", wikiOf([page("bat", { language: "pt" })]));
		expect(found).toMatchObject({ severity: "error", pages: [{ slug: "bat", language: "pt" }] });
	});

	test("reports titles and aliases two pages of one language claim", async () => {
		let wiki = wikiOf(
			[
				page("a", { title: "Bat", aliases: ["bat"] }),
				page("b", { title: "B", aliases: ["BAT"] }),
				page("a", { title: "B", language: "es" }),
			],
			{ translations: [es] },
		);
		let found = await only("duplicate-name", wiki);
		expect(found).toHaveLength(1);
		expect(found[0]!.pages.map((each) => each.slug)).toEqual(["a", "b"]);
	});

	test("reports the pages each language lacks", async () => {
		let pages = [
			page("a"),
			page("b"),
			page("b", { language: "es" }),
			page("c", { language: "es" }),
		];
		let found = await only("missing-translation", wikiOf(pages, { translations: [es] }));
		expect(found.map((each) => [each.subject, each.pages.map(({ slug }) => slug)])).toEqual([
			["en", ["c"]],
			["es", ["a"]],
		]);
	});

	test("reports categories nobody is in, empty lists and columns with no value", async () => {
		let rows = [
			{ id: "life", label: "Life", value: 1 },
			{ id: "secret", label: "Secret", value: 1, spoiler: true },
		];
		let wiki = wikiOf([
			page("bat", { categories: ["Enemies"], infobox: { groups: [{ rows }] }, group: "Animals" }),
			page("cave", { categories: ["Places"] }),
			page("-/category/Quests"),
			page("lists", {
				body: [
					'<page-list category="Enemy" />',
					'<page-list category={["Enemies", "Places"]} />',
					'<page-list category="Enemies" columns={["life", "lief", "secret"]} />',
				].join("\n\n"),
			}),
		]);
		let named = async (kind: WikiProblemKind) =>
			new Set((await only(kind, wiki)).map((each) => each.subject));

		expect(await named("unknown-category")).toEqual(new Set(["Animals", "Enemy", "Quests"]));
		expect(await named("empty-list")).toEqual(new Set(["Enemies + Places"]));
		expect(await named("unknown-column")).toEqual(new Set(["lief", "secret"]));
	});

	test("reads a source that cannot answer every page at once", async () => {
		let pages = [
			page("a", { body: "[[Nope]]", categories: ["Enemies"] }),
			page("-/category/Enemies", { body: "[[Nope]]" }),
			page("a", { language: "es" }),
		];
		let whole = fromPages(() => pages, { language: "en" });
		let source = { ...whole, pages: { ...whole.pages, all: undefined } };
		let [found] = await only("broken-link", wikiOf([], { source, translations: [es] }));
		expect(found!.pages.map((each) => each.slug)).toEqual(["a", "-/category/Enemies"]);
	});

	test("fails when the storage is down", async () => {
		let source = fromPages(() => failure(new Error("Down")), { language: "en" });
		let result = await checkWiki(wikiOf([], { source }));
		expect(isFailure(result) && result.error).toBeInstanceOf(WikiSourceError);
	});
});

describe("configuration", () => {
	test("reports a menu, a box and ids that name nothing", async () => {
		let wiki = wikiOf(
			[
				page("enemies/bat", { title: "The bat", categories: ["Enemies"] }),
				page("cave", { categories: ["Caves"], aliases: ["cavern"] }),
			],
			{
				menu: ["The bat", "Forest"],
				navBoxes: { Enemies: { groups: ["Caves", "Forests"] }, Quests: {} },
			},
		);
		let problems = await check(wiki, ["bat", "cavern", "ghost"]);
		expect(problems.map((each) => [each.kind, each.subject])).toEqual([
			["unknown-category", "Forests"],
			["unknown-category", "Quests"],
			["empty-list", "Caves + Enemies"],
			["unknown-menu-page", "Forest"],
			["uncovered-id", "ghost"],
		]);
	});
});

describe("theme", () => {
	test("reports a template that does not parse and a misspelled element", async () => {
		let messages = await themeMessages({
			"home.liquid": "{% if page %}",
			"article.liquid": "<p>\n<wiki-contnt /></p>",
		});
		expect(messages[0]).toMatch(/^home\.liquid/);
		expect(messages[1]).toMatch(/^article\.liquid, line \d.*<wiki-contnt>/s);
	});

	test.each([
		["{{ page.titel }}", "'page.titel'"],
		["{{ pge.title }}", "'pge'"],
		["{% for item in siblings.items %}{{ item.lable }}{% endfor %}", "'item.lable'"],
		["{% if siblings.previous.ico %}x{% endif %}", "'siblings.previous.ico'"],
		["{% if false %}{% else %}{{ list.nxt }}{% endif %}", "'list.nxt'"],
		["{% assign near = siblings %}{{ near.titel }}", "'near.titel'"],
		['{{ "page.updated" | t: date: page.updatd }}', "'page.updatd'"],
		['{{ "page.upated" | t }}', "'page.upated'"],
		["{{ page.title | upcse }}", "upcse"],
		["{% render 'header' %}", "header"],
	])("reports %s", async (template, mistake) => {
		let messages = await themeMessages({ "article.liquid": template });
		expect(messages).toHaveLength(1);
		expect(messages[0]).toContain(mistake);
		expect(messages[0]).toContain("article.liquid, line 1");
	});

	test("accepts what Liquid adds and what a template defines itself", async () => {
		let template = [
			"{% for fact in page.facts limit: 2 %}{{ forloop.index }}{{ fact.label }}{% endfor %}",
			"{{ page.facts.size }}{{ siblings.items.first.label }}{{ contents[0].children[0].text }}",
			"{% assign words = page.title | split: ' ' %}{{ words.first }}{% capture a %}b{% endcapture %}{{ a }}",
			"{% increment n %}{% case screen %}{% when 'home' %}{{ list.subject.href }}{% endcase %}",
			"{% if page.color == blank or page.image.src contains 'x' %}{% endif %}",
		].join("\n");
		expect(await themeMessages({ "article.liquid": template })).toEqual([]);
	});

	test("reports a variable of the stylesheet nobody declares", async () => {
		let css = ".wiki { color: var(--wiki-inc); margin: var(--wiki-gap, 0) }";
		expect(await themeMessages({ "theme.css": css })).toEqual([
			expect.stringContaining("--wiki-inc"),
		]);
	});

	test("finds a declaration with space before its colon", async () => {
		let css = ".wiki { --wiki-inc : red; color: var(--wiki-inc) }";
		expect(await themeMessages({ "theme.css": css })).toEqual([]);
	});

	test("takes linear time over a long name nothing declares", () => {
		let theme = classic({}, { "theme.css": "--wiki-".repeat(50_000) });
		let start = performance.now();
		expect(checkTheme(theme, {})).toEqual([]);
		expect(performance.now() - start).toBeLessThan(1000);
	});
});

describe("contrast", () => {
	/** The pairs reported for an app's own styles. */
	async function pairs(css: string, pages: Page[] = []): Promise<(string | null)[]> {
		let wiki = wikiOf(pages, { theme: classic({}, { "theme.css": css }) });
		return (await only("low-contrast", wiki)).map((each) => each.subject);
	}

	test("reports text too close to what is behind it, in the scheme where it is", async () => {
		expect(await pairs(":root { --wiki-muted: light-dark(#aaa, #ddd) }")).toEqual([
			"--wiki-muted on --wiki-page (light)",
			"--wiki-muted on --wiki-panel (light)",
		]);
		expect(
			await pairs("@media (prefers-color-scheme: dark) { .wiki { --wiki-ink: #333 } }"),
		).toEqual(["--wiki-ink on --wiki-page (dark)", "--wiki-ink on --wiki-panel (dark)"]);
	});

	test("reads a theme of one scheme, and leaves out print and what it cannot work out", async () => {
		expect(
			await pairs(":root { --wiki-muted: light-dark(#444, #111) } .wiki { color-scheme: light }"),
		).toEqual([]);
		expect(await pairs("@media print { :root { --wiki-ink: #eee } }")).toEqual([]);
		expect(await pairs(":root { --wiki-ink: lab(from white l a b) }")).toEqual([]);
	});

	test("reports a page's color once with its pages, when only that color is hard to read", async () => {
		let css = ":root:has(.wiki) { --wiki-link: var(--wiki-accent) } .wiki { color-scheme: light }";
		let pages = [
			page("a", { color: "#ffee00" }),
			page("b", { color: "#ffee00" }),
			page("c", { color: "#003366" }),
			page("d", { color: "url(x)" }),
		];
		let wiki = wikiOf(pages, { theme: classic({ accent: "#003366" }, { "theme.css": css }) });
		let found = await only("low-contrast", wiki);
		expect(new Set(found.map((each) => each.subject))).toEqual(new Set(["#ffee00", "url(x)"]));
		expect(found[0]!.pages.map((each) => each.slug)).toEqual(["a", "b"]);
	});
});

describe("command", () => {
	/** Runs `wiki check` over a wiki, as an app maps it. */
	function run(wiki: Wiki, args: string[] = []) {
		let contract = commands({ wiki: commands({ check: checkCommand }) });
		let cli = createCLI({ name: "app", commands: contract });
		cli.map(contract.wiki.check, checkHandler(wiki, { ids: ["bat"] }));
		return invoke(cli, ["wiki", "check", ...args]);
	}

	test("exits 0 with only warnings, naming the pages of each", async () => {
		let pages = Array.from({ length: 7 }, (_, index) => page(`p${index}`, { body: "[[Nope]]" }));
		let { code, stdout } = await run(wikiOf(pages));
		expect(code).toBe(0);
		expect(stdout).toContain('warning  broken-link  "Nope" has no page\n    p0 (en)');
		expect(stdout).toContain("and 2 more");
		expect(stdout).toContain("0 errors, 2 warnings");
	});

	test("exits 1 with errors, and prints them as JSON", async () => {
		let { code, stdout } = await run(wikiOf([page("bat", { body: "<tab />" })]), ["--json"]);
		expect(code).toBe(1);
		expect(JSON.parse(stdout)).toEqual([expect.objectContaining({ kind: "invalid-page" })]);
	});

	test("says that a wiki is sound, and fails when it cannot be read", async () => {
		expect((await run(wikiOf([page("bat")]))).stdout).toContain("no problems");
		let source = fromPages(() => failure(new Error("Down")), { language: "en" });
		let { code, stderr } = await run(wikiOf([], { source }));
		expect(code).toBe(1);
		expect(stderr).toContain("Down");
	});
});
