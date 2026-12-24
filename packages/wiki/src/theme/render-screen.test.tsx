/**
 * Proves which template draws each screen, that text from pages stays text, and that every mistake a
 * theme can hold is returned naming the file and what to correct.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LiquidComponentDefinition } from "@sdxc/liquid/remix";

import { renderToString } from "@remix-run/component/server";
import { parseDocument } from "@sdxc/html/document";
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type {
	ArticleScreen,
	NotFoundScreen,
	Screen,
	ScreenFrame,
	Theme,
	ThemeSettings,
} from "../contracts.js";

import { WikiThemeError } from "../errors.js";
import { wikiTranslate } from "../localization/define.js";
import { en, es } from "../localization/index.js";

import { banner } from "./banner.js";
import { bestiary } from "./bestiary.js";
import { classic } from "./classic.js";

import { renderScreen } from "./index.js";

/** The looks of the package, which show the same parts of a page. */
const LOOKS = { classic, banner, bestiary };

/** The default look with some files of an app. */
function theme(files: Record<string, string> = {}, settings: ThemeSettings = {}): Theme {
	return classic(settings, files);
}

/** What surrounds the screens under test, in English. */
function frame(): ScreenFrame {
	return {
		name: "Dungeon Wiki",
		home: "/wiki",
		menu: [{ label: "The caves", href: "/wiki/caves", current: false }],
		language: "en",
		languages: [
			{ label: "English", href: "/wiki/skeleton", current: true, language: "en" },
			{ label: "Español", href: "/wiki/es/skeleton", current: false, language: "es" },
		],
		tools: { search: "/wiki/-/search", index: "/wiki/-/index", random: "/wiki/-/random" },
		license: null,
		translate: wikiTranslate(en),
	};
}

/** An article with every part, changed by what a test is about. */
function article(
	page: Partial<ArticleScreen["page"]> = {},
	changes: Partial<ArticleScreen> = {},
): ArticleScreen {
	return {
		...frame(),
		template: "article",
		page: {
			slug: "skeleton",
			language: "en",
			title: "Skeleton",
			body: "",
			categories: ["Enemies"],
			aliases: [],
			spoiler: false,
			...page,
		},
		article: {
			content: <p id="text">It guards the caves.</p>,
			infobox: <dl id="facts" />,
			see: <p id="other">See also Bones.</p>,
			navBoxes: null,
			facts: [{ id: "life", label: "Life", value: "3" }],
			contents: [
				{ id: "combat", text: "Combat", children: [{ id: "drops", text: "Drops", children: [] }] },
				{ id: "history", text: "History", children: [] },
			],
			description: "It guards the caves.",
		},
		categories: [{ label: "Enemies", href: "/wiki/-/category/Enemies", current: false }],
		linksHere: "/wiki/-/links/skeleton",
		siblings: {
			title: "The caves",
			href: "/wiki/caves",
			items: ["Archer", "Skeleton", "Wolf"].map((label) => ({
				label,
				href: `/wiki/${label.toLowerCase()}`,
				current: label === "Skeleton",
				icon: `/images/${label.toLowerCase()}.png`,
				language: "en",
			})),
		},
		...changes,
	};
}

/** A missing page that Spanish has. */
function missing(): NotFoundScreen {
	return {
		...frame(),
		template: "not-found",
		available: [{ label: "Español", href: "/wiki/es/cuevas", current: false, language: "es" }],
	};
}

/** Draws a screen and reads it back as a document. */
async function draw(
	screen: Screen,
	look: Theme = theme(),
	components: Record<string, LiquidComponentDefinition> = {},
) {
	return unwrap(
		parseDocument(await renderToString(unwrap(renderScreen(screen, look, components)))),
	);
}

/** The message a screen fails with, or an empty string when it draws. */
function problem(
	templates: Record<string, string>,
	screen: Screen = article(),
	components: Record<string, LiquidComponentDefinition> = {},
): string {
	let result = renderScreen(screen, theme(templates), components);
	if (!isFailure(result)) return "";
	expect(result.error).toBeInstanceOf(WikiThemeError);
	return result.error.message;
}

describe.each(Object.entries(LOOKS))("the %s look", (_name, look) => {
	test("draws every screen with its menu, its neighbors and what the page has", async () => {
		let document = await draw(article(), look());

		expect(document.querySelectorAll("h1")).toHaveLength(1);
		expect(document.querySelectorAll("main")).toHaveLength(1);
		expect(document.querySelector('.wiki-menu a[href="/wiki/caves"]')).not.toBeNull();
		expect(document.querySelector(".wiki-siblings [aria-current]")?.textContent).toBe("Skeleton");
		expect(document.querySelector(".wiki-siblings img")?.getAttribute("src")).toContain("archer");
		expect(document.querySelector(".wiki-infobox #facts")).not.toBeNull();
		expect(document.querySelector(".wiki-content #text")).not.toBeNull();
		expect(document.querySelector("[data-wiki-spoiler-toggle]")).not.toBeNull();

		for (let screen of [article({}, { template: "home" }), missing()]) {
			expect((await draw(screen, look())).querySelectorAll("h1")).toHaveLength(1);
		}
	});

	test("draws a page with nothing around it", async () => {
		let screen = article({}, { menu: [], siblings: null });
		screen.article = { ...screen.article, infobox: null, see: null, facts: [], contents: [] };
		let document = await draw(screen, look());

		expect(
			document.querySelector(".wiki-menu, .wiki-siblings, .wiki-facts, .wiki-pager"),
		).toBeNull();
		expect(document.querySelector(".wiki-content #text")).not.toBeNull();
	});
});

test("the banner shows the facts and the picture large", async () => {
	let infobox = { images: [{ src: "/skeleton.png" }], groups: [] };
	let document = await draw(article({ infobox }), banner());

	expect(document.querySelector(".wiki-facts dt")?.textContent).toBe("Life");
	expect(document.querySelector(".wiki-facts dd")?.textContent).toBe("3");
	expect(document.querySelector(".wiki-picture")?.getAttribute("src")).toBe("/skeleton.png");
});

test("the classic look links the pages before and after", async () => {
	let document = await draw(article());

	expect(document.querySelector('[rel="prev"]')?.getAttribute("href")).toBe("/wiki/archer");
	expect(document.querySelector('[rel="next"]')?.getAttribute("aria-label")).toBe("Next: Wolf");
});

describe("the package's templates", () => {
	test("place every part of an article", async () => {
		let document = await draw(article({ updatedAt: new Date("2026-12-24T10:00:00Z") }));

		expect(document.querySelector("h1")?.textContent).toBe("Skeleton");
		expect(document.querySelector(".wiki-infobox #facts")).not.toBeNull();
		expect(document.querySelector(".wiki-content #text")).not.toBeNull();
		expect(document.querySelector(".wiki-see #other")).not.toBeNull();
		expect(document.querySelector('.wiki-contents a[href="#drops"]')?.textContent).toBe("Drops");
		expect(document.querySelector("time")?.textContent).toContain("December 24, 2026");
		expect(document.querySelector(".wiki-notice")).toBeNull();
	});

	test("leave out what a page does not have", async () => {
		let screen = article();
		screen.languages = screen.languages.slice(0, 1);
		screen.article = { ...screen.article, infobox: null, see: null, contents: [] };
		let document = await draw(screen);

		for (let part of ["infobox", "see", "contents", "contents-button", "language", "footer"]) {
			expect(document.querySelector(`.wiki-${part}`), part).toBeNull();
		}
	});

	test("say a page is untranslated, and mark its text with its own language", async () => {
		let screen = article({}, { language: "es", translate: wikiTranslate(es) });
		let document = await draw(screen);

		expect(document.querySelector(".wiki-notice")?.textContent).toContain("español");
		expect(document.querySelector("h1")?.getAttribute("lang")).toBe("en");
		expect(document.querySelector(".wiki-content")?.getAttribute("lang")).toBe("en");
	});

	test("link a missing page to the languages that have it", async () => {
		let document = await draw(missing());

		expect(document.querySelector("h1")?.textContent).toBe("Page not found");
		expect(document.querySelector('.wiki-elsewhere a[hreflang="es"]')?.getAttribute("href")).toBe(
			"/wiki/es/cuevas",
		);
		expect(document.querySelector(".wiki-action")?.getAttribute("href")).toBe("/wiki");
	});

	test("draw the home page with its own template", async () => {
		let document = await draw(article({}, { template: "home" }));

		expect(document.querySelector(".wiki-home #text")).not.toBeNull();
	});
});

describe("choosing a template", () => {
	let boss = article({ template: "boss" });

	test("prefers the variant, then the theme's article, then the package's", async () => {
		let variant = { "article.boss.liquid": "<i>boss</i>", "article.liquid": "<i>article</i>" };
		let plain = { "article.liquid": "<i>article</i>" };

		expect((await draw(boss, theme(variant))).querySelector("i")?.textContent).toBe("boss");
		expect((await draw(article(), theme(variant))).querySelector("i")?.textContent).toBe("article");
		expect((await draw(boss, theme(plain))).querySelector("i")?.textContent).toBe("article");
		expect((await draw(boss)).querySelector("h1")?.textContent).toBe("Skeleton");
	});

	test("ignores a variant named after a property every object has", async () => {
		expect((await draw(article({ template: "__proto__" }))).querySelector("h1")).not.toBeNull();
	});

	test("replaces the layout, home and missing page on their own", async () => {
		let look = theme({
			"/wiki/theme/layout.liquid": "<b><wiki-screen /></b>",
			"/wiki/theme/home.liquid": "<i>home</i>",
			"/wiki/theme/not-found.liquid": "<i>missing</i>",
		});

		expect(
			(await draw(article({}, { template: "home" }), look)).querySelector("b i")?.textContent,
		).toBe("home");
		expect((await draw(missing(), look)).querySelector("b i")?.textContent).toBe("missing");
		expect((await draw(article(), look)).querySelector("b h1")?.textContent).toBe("Skeleton");
	});

	test("draws the app's components with the values the template passes", async () => {
		let components = {
			"health-bar": {
				component: (handle: { props: { name: string } }) => () => (
					<meter title={handle.props.name} />
				),
			} as unknown as LiquidComponentDefinition,
		};
		let look = theme({ "article.liquid": "<health-bar name={{ page.title }} />" });

		let document = await draw(article(), look, components);
		expect(document.querySelector("meter")?.getAttribute("title")).toBe("Skeleton");
	});
});

describe("text from pages", () => {
	let hostile = `"><img src=x onerror=alert(1)><script>alert(1)</script>{{ wiki.name }}`;

	test("prints a hostile title as text", async () => {
		let screen = article({ title: hostile });
		screen.article.contents[0]!.text = hostile;
		let document = await draw(screen);

		expect(document.querySelector("h1")?.textContent).toBe(hostile);
		expect(document.querySelector('.wiki-contents a[href="#combat"]')?.textContent).toBe(hostile);
		expect(document.querySelector("script, [onerror]")).toBeNull();
	});

	test("keeps a hostile title inside an attribute", async () => {
		let look = theme({ "article.liquid": `<i title="{{ page.title }}"></i>` });
		let document = await draw(article({ title: hostile }), look);

		expect(document.querySelector("i")?.getAttribute("title")).toBe(hostile);
		expect(document.querySelector("script, img")).toBeNull();
	});
});

describe("mistakes in a theme", () => {
	test("name the file and line of invalid syntax", () => {
		expect(problem({ "article.liquid": "<p>\n{% if page.title %}" })).toMatch(
			/^article\.liquid, line 2, column 1: 'if' tag was never closed/,
		);
	});

	test("list what exists beside a misspelled variable", () => {
		expect(problem({ "article.liquid": "{{ page.titel }}" })).toMatch(
			/Undefined variable 'page\.titel'; 'page' has title, slug/,
		);
		expect(problem({ "article.liquid": "{{ titel }}" })).toMatch(/templates receive screen, wiki/);
	});

	test("explain a variable that is empty on a screen", () => {
		expect(problem({ "layout.liquid": "{{ page.title }}<wiki-screen />" }, missing())).toMatch(
			/^layout\.liquid, line 1, .*'page' is empty on this screen, so test it with 'if' first/,
		);
	});

	test("name an unknown filter, message, tag or partial", () => {
		expect(problem({ "article.liquid": "{{ page.title | upcsae }}" })).toContain("'upcsae'");
		expect(problem({ "article.liquid": `{{ "page.nope" | t }}` })).toContain("'page.nope'");
		expect(problem({ "article.liquid": "{% nope %}" })).toContain("'nope'");
		expect(problem({ "article.liquid": "{% render 'card' %}" })).toContain("'card'");
	});

	test("name a misspelled or misplaced element", () => {
		expect(problem({ "article.liquid": "<wiki-contnet />" })).toMatch(
			/Unknown element <wiki-contnet>; use <wiki-content \/>/,
		);
		expect(problem({ "article.liquid": "<wiki-screen />" })).toContain("layout.liquid only");
		expect(problem({ "layout.liquid": "<main></main>" })).toContain("Add <wiki-screen />");
	});

	test("refuse a setting that breaks the styles and a component under a reserved name", () => {
		let broken = renderScreen(article(), theme({}, { accent: "red; } body {" }), {});
		expect(isFailure(broken) && broken.error.message).toContain("is not a CSS color");

		let taken = { "wiki-content": { component: () => () => null } };
		expect(problem({}, article(), taken)).toContain("Rename the component 'wiki-content'");
	});

	test("affect only the screens that use the file", () => {
		let look = theme({ "article.boss.liquid": "{% if" });

		expect(isFailure(renderScreen(article({ template: "boss" }), look, {}))).toBe(true);
		expect(isFailure(renderScreen(article(), look, {}))).toBe(false);
	});
});

test("parses each template once per theme", () => {
	let look = theme();
	let reads = 0;
	Object.defineProperty(look.templates, "article.liquid", {
		get() {
			reads++;
			return "<wiki-content />";
		},
	});

	unwrap(renderScreen(article(), look, {}));
	unwrap(renderScreen(article(), look, {}));

	expect(reads).toBe(1);
});
