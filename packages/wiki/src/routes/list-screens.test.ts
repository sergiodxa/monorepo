/**
 * Tests for the screens that list pages, from the request to what the theme and the document are given,
 * over a wiki in two languages with spoilers in every place they could show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { failure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { ListScreen, Screen, WikiOptions } from "../contracts.js";
import type { Page } from "../types.js";

import { WikiSourceError } from "../errors.js";
import { fromPages } from "../source/from-pages.js";

import { setup } from "./fixtures/setup.js";

/** A page with the fields a case is about. */
function page(slug: string, title: string, fields: Partial<Page> = {}): Page {
	return {
		slug,
		title,
		language: "en",
		body: "",
		categories: [],
		aliases: [],
		spoiler: false,
		...fields,
	};
}

/** The pages of the wiki the cases read. */
const PAGES = [
	page("home", "Welcome"),
	page("caves", "Caves", { body: "Home of the [[Bat]].", icon: "/caves.png" }),
	page("caves", "Cuevas", { language: "es", body: "Hogar del [[Bat]]." }),
	page("bat", "Bat", { categories: ["Enemies"], body: "It flies in the caves.", sort: "bat" }),
	page("lich", "Lich", {
		categories: ["Enemies", "Endings"],
		body: "Commands every [[Bat]].",
		spoiler: true,
	}),
	page("7-keys", "7 keys", { categories: ["Items"] }),
	page("mate", "Mate", { language: "es", categories: ["Bebidas"] }),
	page("-/category/Enemies", "Enemies", { body: "They bite.", color: "#ff0000" }),
	page("-/category/Enemies", "Criaturas", { language: "es", body: "Muerden." }),
	page("-/category/Maps", "Maps"),
];

/** A mapped wiki over the pages, with a page of many when a case is about parts. */
function wiki(options: Partial<WikiOptions> = {}, pages: Page[] = PAGES) {
	let mounted = setup({ source: fromPages(() => pages, { language: "en" }), ...options });
	mounted.map();
	return mounted;
}

/** Many pages of one category, each linking to the bat, with a spoiler after every three. */
function crowd(count: number): Page[] {
	return Array.from({ length: count }, (_, index) =>
		page(`p${index}`, `Page ${String(index).padStart(4, "0")}`, {
			categories: ["Crowd"],
			body: "Near a [[Bat]].",
			spoiler: index % 4 === 3,
		}),
	);
}

/** The screen as a list; anything else fails the test. */
function list(screen: Screen | undefined): ListScreen {
	if (screen === undefined || !("groups" in screen)) throw new Error("The screen lists nothing");
	return screen;
}

/** The labels under each heading. */
function labels(screen: Screen | undefined): [string | null, string[]][] {
	return list(screen).groups.map(({ title, entries }) => [
		title,
		entries.map((each) => each.label),
	]);
}

describe("index", () => {
	test("lists every page by letter and every category", async () => {
		let { get, screens, documents } = wiki();
		let response = await get("/wiki/-/index");

		expect(response.status).toBe(200);
		expect(labels(screens[0])).toEqual([
			["#", ["7 keys"]],
			["B", ["Bat"]],
			["C", ["Caves"]],
			["W", ["Welcome"]],
		]);
		expect(screens[0]).toMatchObject({
			template: "index",
			title: "All pages",
			article: null,
			query: null,
			subject: null,
			next: null,
			categories: [
				{ label: "Enemies", href: "/wiki/-/category/Enemies", count: 1 },
				{ label: "Items", href: "/wiki/-/category/Items", count: 1 },
			],
		});
		expect(list(screens[0]).groups[2]?.entries[0]).toEqual({
			label: "Caves",
			href: "/wiki/caves",
			icon: "/caves.png",
			language: "en",
			excerpt: null,
		});
		expect(documents[0]).toMatchObject({
			title: "All pages",
			canonical: "/wiki/-/index",
			alternates: [
				{ language: "en", href: "/wiki/-/index" },
				{ language: "es", href: "/wiki/es/-/index" },
			],
			index: true,
		});
	});

	test("answers in another language, with untranslated pages marked", async () => {
		let { get, screens, documents } = wiki();
		await get("/wiki/es/-/index");

		expect(labels(screens[0])).toEqual([
			["#", ["7 keys"]],
			["B", ["Bat"]],
			["C", ["Cuevas"]],
			["M", ["Mate"]],
			["W", ["Welcome"]],
		]);
		expect(list(screens[0]).groups[1]?.entries[0]).toMatchObject({
			href: "/wiki/es/bat",
			language: "en",
		});
		expect(list(screens[0]).categories).toEqual([
			{ label: "Bebidas", href: "/wiki/es/-/category/Bebidas", count: 1 },
			{ label: "Criaturas", href: "/wiki/es/-/category/Enemies", count: 1 },
			{ label: "Items", href: "/wiki/es/-/category/Items", count: 1 },
		]);
		expect(documents[0]?.canonical).toBe("/wiki/es/-/index");
	});

	test("leaves out a category whose description is a spoiler", async () => {
		let secret = page("-/category/Items", "Items", { spoiler: true });
		let { get, screens } = wiki({}, [...PAGES, secret]);
		await get("/wiki/-/index");

		expect(list(screens[0]).categories.map((category) => category.label)).toEqual(["Enemies"]);
	});
});

describe("paging", () => {
	test.each([
		["/wiki/-/index", 150, 100],
		["/wiki/es/-/index", 150, 100],
		["/wiki/-/category/Crowd", 150, 100],
		["/wiki/-/links/bat", 150, 100],
		["/wiki/-/search?q=page", 60, 20],
	])("shows each page of %s once and no spoiler", async (path, shown, size) => {
		let pages = path.includes("links") ? [...crowd(200), page("bat", "Bat")] : crowd(200);
		if (path.includes("search")) pages = crowd(80);
		let { get, screens, documents } = wiki({}, pages);

		let seen: string[] = [];
		let sizes: number[] = [];
		let hidden = new Set(pages.filter((each) => each.spoiler).map((each) => each.slug));
		let next: string | null = path;
		while (next !== null) {
			let { searchParams } = new URL(next, "https://game.com");
			expect(hidden).not.toContain(searchParams.get("cursor"));
			expect((await get(next)).status).toBe(200);
			let screen = list(screens.at(-1));
			let entries = screen.groups.flatMap((group) => group.entries);
			sizes.push(entries.length);
			seen.push(...entries.map((entry) => entry.label));
			next = screen.next;
		}

		expect(seen).toHaveLength(shown);
		expect(new Set(seen).size).toBe(seen.length);
		expect(sizes.slice(0, -1).every((each) => each === size)).toBe(true);
		expect(documents.slice(1).every((document) => !document.index)).toBe(true);
	});

	test("offers no more when only spoilers are left", async () => {
		let pages = [...crowd(133), page("z", "Zed", { spoiler: true })];
		let { get, screens } = wiki(
			{},
			pages.filter((each) => !each.spoiler || each.slug === "z"),
		);
		await get("/wiki/-/index");

		expect(list(screens[0]).next).toBeNull();
	});

	test("keeps a later part out of search engines, under its own address", async () => {
		let { get, documents } = wiki({}, crowd(200));
		await get("/wiki/-/index?cursor=p4");

		expect(documents[0]).toMatchObject({
			canonical: "/wiki/-/index?cursor=p4",
			alternates: [],
			index: false,
		});
	});

	test("counts what a category lists", async () => {
		let { get, screens } = wiki({}, crowd(20));
		await get("/wiki/-/index");
		await get("/wiki/-/category/Crowd");

		let listed = list(screens[1]).groups.flatMap((group) => group.entries).length;
		expect(list(screens[0]).categories).toMatchObject([{ label: "Crowd", count: listed }]);
	});
});

describe("category", () => {
	test("shows its description and its pages", async () => {
		let { get, screens, documents } = wiki({
			theme: { templates: {}, stylesheet: "a{}", settings: {} },
		});
		await get("/wiki/-/category/Enemies");

		expect(labels(screens[0])).toEqual([["B", ["Bat"]]]);
		expect(screens[0]).toMatchObject({
			template: "category",
			title: "Enemies",
			article: { content: "They bite." },
			articleLanguage: "en",
			categories: [],
			next: null,
		});
		expect(documents[0]).toMatchObject({
			title: "Enemies",
			description: "About Enemies",
			canonical: "/wiki/-/category/Enemies",
			index: true,
		});
		expect(documents[0]?.stylesheet).toContain("#ff0000");
	});

	test("keeps its name and translates its title", async () => {
		let { get, screens, documents } = wiki();
		await get("/wiki/es/-/category/Enemies");

		expect(screens[0]).toMatchObject({
			title: "Criaturas",
			article: { content: "Muerden." },
			articleLanguage: "es",
		});
		expect(screens[0]?.languages.map((link) => link.href)).toEqual([
			"/wiki/-/category/Enemies",
			"/wiki/es/-/category/Enemies",
		]);
		expect(documents[0]?.alternates).toHaveLength(2);
	});

	test("needs no description, and no pages when it has one", async () => {
		let { get, screens, documents } = wiki();
		await get("/wiki/es/-/category/Items");
		await get("/wiki/-/category/Maps");

		expect(screens[0]).toMatchObject({ title: "Items", article: null, articleLanguage: null });
		expect(documents[0]?.description).toBe("Items");
		expect(list(screens[1]).groups).toEqual([]);
	});

	test("is linked only in the languages that have it", async () => {
		let { get, screens } = wiki();
		await get("/wiki/es/-/category/Bebidas");
		let missing = await get("/wiki/-/category/Bebidas");

		expect(screens[0]?.languages.map((link) => link.language)).toEqual(["es"]);
		expect(missing.status).toBe(404);
		expect(screens[1]).toMatchObject({
			template: "not-found",
			available: [{ language: "es", href: "/wiki/es/-/category/Bebidas" }],
		});
	});

	test.each(["Nope", "Endings"])("answers 404 for %s, with nothing to show", async (name) => {
		let { get } = wiki();

		for (let prefix of ["", "/es", "/pt"]) {
			expect((await get(`/wiki${prefix}/-/category/${name}`)).status).toBe(404);
		}
	});

	test("leads other spellings to its name", async () => {
		let { get } = wiki();
		let listed = await get("/wiki/es/-/category/items");
		let described = await get("/wiki/-/category/MAPS");
		let language = await get("/wiki/pt/-/category/Enemies");

		expect([listed.status, listed.headers.get("Location")]).toEqual([
			308,
			"/wiki/es/-/category/Items",
		]);
		expect(described.headers.get("Location")).toBe("/wiki/-/category/Maps");
		expect([language.status, language.headers.get("Location")]).toEqual([
			307,
			"/wiki/-/category/Enemies",
		]);
	});
});

describe("search", () => {
	test("lists what it found in one group, with excerpts", async () => {
		let { get, screens, documents } = wiki();
		await get("/wiki/-/search?q=%20caves%20");

		expect(labels(screens[0])).toEqual([[null, ["Caves", "Bat"]]]);
		expect(list(screens[0]).groups[0]?.entries[1]?.excerpt).toBe("It flies in the caves.");
		expect(screens[0]).toMatchObject({ template: "search", query: "caves", next: null });
		expect(screens[0]?.languages[1]?.href).toBe("/wiki/es/-/search?q=caves");
		expect(documents[0]).toMatchObject({ index: false, alternates: [] });
		expect(documents[0]?.title).toContain("caves");
	});

	test("answers in another language", async () => {
		let { get, screens } = wiki();
		await get("/wiki/es/-/search?q=cuevas");

		expect(labels(screens[0])).toEqual([[null, ["Cuevas"]]]);
		expect(screens[0]?.language).toBe("es");
	});

	test("finds no spoiler", async () => {
		let { get, screens } = wiki();
		await get("/wiki/-/search?q=lich");

		expect(screens[0]).toMatchObject({ query: "lich", groups: [], next: null });
	});

	test.each(["", "?q=", "?q=%20&cursor=caves"])("invites to write with %j", async (query) => {
		let { get, screens, documents } = wiki();
		await get(`/wiki/-/search${query}`);

		expect(screens[0]).toMatchObject({ query: "", groups: [], next: null });
		expect(documents[0]).toMatchObject({ title: "Search the wiki", index: false });
	});

	test("cuts a long query between characters", async () => {
		let { get, screens } = wiki();
		await get(`/wiki/-/search?q=${encodeURIComponent("🦇".repeat(500))}`);

		expect(list(screens[0]).query).toBe("🦇".repeat(200));
	});
});

describe("links", () => {
	test("lists the pages that link to one", async () => {
		let { get, screens, documents } = wiki();
		await get("/wiki/es/-/links/bat");

		expect(labels(screens[0])).toEqual([[null, ["Cuevas"]]]);
		expect(screens[0]).toMatchObject({
			template: "links",
			subject: { label: "Bat", href: "/wiki/es/bat" },
		});
		expect(documents[0]).toMatchObject({
			canonical: "/wiki/es/-/links/bat",
			alternates: [],
			index: false,
		});
	});

	test("answers a page nothing links to, and 404 for one that does not exist", async () => {
		let { get, screens } = wiki();

		expect((await get("/wiki/-/links/7-keys")).status).toBe(200);
		expect(list(screens[0]).groups).toEqual([]);
		expect((await get("/wiki/-/links/nope")).status).toBe(404);
	});
});

describe("random", () => {
	test("leads to a page in the language, stored by no cache", async () => {
		let { get } = wiki({}, [page("caves", "Caves"), page("lich", "Lich", { spoiler: true })]);
		let response = await get("/wiki/es/-/random?from=x");

		expect(response.status).toBe(307);
		expect(response.headers.get("Location")).toBe("/wiki/es/caves");
		expect(response.headers.get("Cache-Control")).toBe("no-store");
	});

	test("leads to the home page of an empty wiki", async () => {
		let { get } = wiki({ version: undefined }, []);
		let response = await get("/wiki/es/-/random");

		expect(response.headers.get("Location")).toBe("/wiki/es");
		expect(response.headers.get("Cache-Control")).toBe("no-store");
	});
});

describe("caching", () => {
	/** The validator of an address. */
	async function tagOf(get: ReturnType<typeof wiki>["get"], path: string): Promise<string | null> {
		return (await get(path)).headers.get("ETag");
	}

	test.each(["/wiki/-/index", "/wiki/es/-/category/Enemies", "/wiki/-/links/bat"])(
		"lets shared caches keep %s",
		async (path) => {
			let { get, screens } = wiki();
			let first = await get(path);
			let headers = { "If-None-Match": first.headers.get("ETag") ?? "" };

			expect(first.headers.get("Cache-Control")).toBe("public, max-age=300");
			expect((await get(`${path}?utm_source=x&q=bat`, { headers })).status).toBe(304);
			expect((await get(`${path}?cursor=bat`, { headers })).status).toBe(200);
			expect(screens).toHaveLength(2);
		},
	);

	test("keeps a search out of shared caches, told apart by what it reads", async () => {
		let { get } = wiki();
		let first = await get("/wiki/-/search?q=bat");
		let tag = first.headers.get("ETag");

		expect(first.headers.get("Cache-Control")).toBe("private, max-age=300");
		expect(tag).not.toBeNull();
		expect(await tagOf(get, "/wiki/-/search?utm_source=x&q=%20bat")).toBe(tag);
		expect(await tagOf(get, "/wiki/-/search?q=caves")).not.toBe(tag);
		expect(await tagOf(get, "/wiki/-/search?q=bat&cursor=bat")).not.toBe(tag);
		expect(await tagOf(get, "/wiki/es/-/search?q=bat")).not.toBe(tag);
	});

	test("asks every time without the name of a build", async () => {
		let { get } = wiki({ version: undefined });
		let index = await get("/wiki/-/index");
		let search = await get("/wiki/-/search?q=bat");

		expect(index.headers.get("Cache-Control")).toBe("public, no-cache");
		expect(search.headers.get("Cache-Control")).toBe("private, no-cache");
		expect(search.headers.has("ETag")).toBe(false);
	});
});

test.each([
	["/wiki/-/index", "list"],
	["/wiki/-/search?q=bat", "search"],
	["/wiki/-/links/bat", "linkingTo"],
	["/wiki/-/random", "random"],
] as const)("answers an uncached 500 when the source fails at %s", async (path, question) => {
	let source = fromPages(() => PAGES, { language: "en" });
	source.pages[question] = async () => failure(new WikiSourceError("offline"));
	let { get, records } = wiki({ source });
	let response = await get(path);

	expect(response.status).toBe(500);
	expect(response.headers.get("Cache-Control")).toBe("no-store");
	expect(records[0]).toMatchObject({ "error.type": "WikiSourceError" });
});
