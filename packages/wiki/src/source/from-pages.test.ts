/**
 * Tests for the source that answers from memory: how pages are loaded, resolved by name, listed in a
 * language with the fallback's behind it, and searched without giving spoilers away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { failure, isFailure, success, unwrap } from "@sdxc/result";
import { describe, expect, test, vi } from "vitest";

import type { List, Page, PageSummary } from "../types.js";

import { WikiContentError, WikiSourceError } from "../errors.js";

import { fromPages } from "./from-pages.js";

/** A page with the fields a case is about. */
function page(slug: string, fields: Partial<Page> = {}): Page {
	return {
		slug,
		language: "en",
		title: slug,
		body: "",
		categories: [],
		aliases: [],
		spoiler: false,
		...fields,
	};
}

/** A source over pages whose fallback language is English. */
function sourceOf(...pages: Page[]) {
	return fromPages(() => pages, { language: "en" });
}

/** What a list shows, as `language:slug`. */
function shown(list: List<PageSummary>): string[] {
	return list.items.map((item) => `${item.language}:${item.slug}`);
}

describe("loading", () => {
	test("waits for the first question, then loads once for everyone", async () => {
		let load = vi.fn(async () => [page("caves")]);
		let source = fromPages(load, { language: "en" });
		expect(load).not.toHaveBeenCalled();

		await Promise.all([source.pages.find("caves", "en"), source.categories.list("en")]);
		await source.pages.find("caves", "en");

		expect(load).toHaveBeenCalledTimes(1);
	});

	test("loads again when the request that was loading ended halfway", async () => {
		let load = vi.fn(async () => [page("caves")]);
		let source = fromPages(load, { language: "en" });
		let lost = Promise.reject(new Error("created by a request that has since ended"));
		vi.spyOn(Promise.prototype, "finally").mockReturnValueOnce(lost);

		let [found, listed] = await Promise.all([
			source.pages.find("caves", "en"),
			source.categories.list("en"),
		]);

		expect([isFailure(found), isFailure(listed)]).toEqual([false, false]);
		expect(load).toHaveBeenCalledTimes(2);
		vi.restoreAllMocks();
	});

	test.each([
		["throws", () => Promise.reject(new Error("offline"))],
		["answers a failure", () => failure(new WikiContentError("offline"))],
	])("reports a load that %s and tries again on the next question", async (_, fail) => {
		let load = vi
			.fn<() => Promise<never> | ReturnType<typeof failure<Error>> | Page[]>()
			.mockImplementationOnce(fail)
			.mockImplementation(() => [page("caves")]);
		let source = fromPages(load, { language: "en" });

		let results = await Promise.all([source.pages.find("caves", "en"), source.pages.random("en")]);
		for (let result of results) {
			if (!isFailure(result)) throw new Error("The load succeeded");
			expect(result.error).toBeInstanceOf(WikiSourceError);
			expect(result.error.message).toContain("offline");
			expect(result.error.cause).toMatchObject({ message: "offline" });
		}

		expect(unwrap(await source.pages.find("caves", "en"))?.slug).toBe("caves");
		expect(load).toHaveBeenCalledTimes(2);
	});

	test("accepts a result", async () => {
		let source = fromPages(() => success([page("caves")]), { language: "en" });

		expect(unwrap(await source.pages.find("caves", "en"))?.slug).toBe("caves");
	});

	test("refuses two pages at one address", async () => {
		let result = await sourceOf(page("caves"), page("caves")).pages.find("caves", "en");

		if (!isFailure(result)) throw new Error("The load succeeded");
		expect(result.error.message).toContain('"caves" (en)');
	});
});

describe("pages.find", () => {
	test("answers the exact language only", async () => {
		let source = sourceOf(page("caves", { title: "Caves" }));

		expect(unwrap(await source.pages.find("caves", "en"))?.title).toBe("Caves");
		expect(unwrap(await source.pages.find("caves", "es"))).toBeNull();
		expect(unwrap(await source.pages.find("nope", "en"))).toBeNull();
	});

	test("matches an address however its accents are encoded", async () => {
		let source = sourceOf(page("dragón".normalize("NFD")));

		expect(unwrap(await source.pages.find("dragón".normalize("NFC"), "en"))).not.toBeNull();
	});
});

describe("pages.existing", () => {
	let source = sourceOf(
		page("caves", { title: "Dark Caves", aliases: ["Caverns"] }),
		page("caves", { language: "es", title: "Cuevas", aliases: ["Cavernas"] }),
		page("enemies/lich", { title: "Lich" }),
		page("lich", { title: "Somewhere else" }),
		page("music/c", { title: "C# minor" }),
		page("-/category/caves", { title: "Dark Caves" }),
	);

	test.each([
		["Dark Caves", "en", "en:caves"],
		["dark  caves", "en", "en:caves"],
		["caverns", "en", "en:caves"],
		["CAVES", "en", "en:caves"],
		["/caves/", "en", "en:caves"],
		["Dark Caves#Depths", "en", "en:caves"],
		["C# minor", "en", "en:music/c"],
		["C# minor#Tempo", "en", "en:music/c"],
		["lich", "en", "en:enemies/lich"],
		["cuevas", "es", "es:caves"],
		["Caverns", "es", "es:caves"],
		["Lich", "es", "en:enemies/lich"],
	])("resolves %s in %s", async (target, language, expected) => {
		let found = unwrap(await source.pages.existing([target], language)).get(target);

		expect(`${found?.language}:${found?.slug}`).toBe(expected);
	});

	test("leaves out what names no page", async () => {
		let found = unwrap(await source.pages.existing(["Cuevas", "Nope", "#Section", ""], "en"));

		expect(found.size).toBe(0);
	});

	test("answers a summary without the page's text", async () => {
		let found = unwrap(await source.pages.existing(["Lich"], "en")).get("Lich");

		expect(found).not.toHaveProperty("body");
	});
});

describe("pages.translations", () => {
	test("names every language, the fallback first", async () => {
		let source = sourceOf(page("caves", { language: "es" }), page("caves"));

		expect(unwrap(await source.pages.translations("caves"))).toEqual(["en", "es"]);
		expect(unwrap(await source.pages.translations("nope"))).toEqual([]);
	});
});

describe("pages.list", () => {
	test("orders by sort or title as the language does", async () => {
		let source = sourceOf(
			page("z", { title: "Zorro" }),
			page("n", { title: "ñu" }),
			page("nz", { title: "nz" }),
			page("last", { title: "The Abyss", sort: "Zz" }),
		);

		expect(shown(unwrap(await source.pages.list({ language: "es" })))).toEqual([
			"en:nz",
			"en:n",
			"en:z",
			"en:last",
		]);
	});

	test("shows an untranslated page once, in the fallback language", async () => {
		let source = sourceOf(
			page("caves", { title: "Caves" }),
			page("caves", { title: "Cuevas", language: "es" }),
			page("lich", { title: "Lich" }),
			page("solo", { title: "Solo", language: "es" }),
		);

		expect(shown(unwrap(await source.pages.list({ language: "es" })))).toEqual([
			"es:caves",
			"en:lich",
			"es:solo",
		]);
		expect(shown(unwrap(await source.pages.list({ language: "en" })))).toEqual([
			"en:caves",
			"en:lich",
		]);
	});

	test("leaves out category descriptions", async () => {
		let source = sourceOf(page("-/category/Enemies"), page("caves"));

		expect(shown(unwrap(await source.pages.list({ language: "en" })))).toEqual(["en:caves"]);
		expect(unwrap(await source.pages.find("-/category/Enemies", "en"))).not.toBeNull();
	});

	test("continues from a cursor to the end", async () => {
		let source = sourceOf(page("a"), page("b"), page("c"));

		let first = unwrap(await source.pages.list({ language: "en", limit: 2 }));
		expect(shown(first)).toEqual(["en:a", "en:b"]);
		if (first.cursor === null) throw new Error("The list ended");

		let second = unwrap(
			await source.pages.list({ language: "en", limit: 2, cursor: first.cursor }),
		);
		expect(shown(second)).toEqual(["en:c"]);
		expect(second.cursor).toBeNull();
	});

	test("continues past spoilers with a cursor that does not name them", async () => {
		let source = sourceOf(
			page("a", { spoiler: true }),
			page("b"),
			page("c", { spoiler: true }),
			page("d", { spoiler: true }),
			page("e"),
		);

		let seen: string[] = [];
		let cursors: string[] = [];
		let cursor: string | undefined;
		do {
			let part = unwrap(await source.pages.list({ language: "en", limit: 1, cursor }));
			seen.push(...shown(part));
			cursor = part.cursor ?? undefined;
			if (cursor !== undefined) cursors.push(cursor);
		} while (cursor !== undefined);

		expect(seen).toEqual(["en:a", "en:b", "en:c", "en:d", "en:e"]);
		expect(cursors).toEqual(["~1", "b", "b~1", "b~2"]);
	});

	test("skips no page when a spoiler a cursor counted is gone", async () => {
		let source = sourceOf(page("a"), page("b"), page("c"));

		let part = unwrap(await source.pages.list({ language: "en", cursor: "a~2" }));
		expect(shown(part)).toEqual(["en:b", "en:c"]);
	});

	test("ends with no cursor when the last page is full, and restarts on an unknown one", async () => {
		let source = sourceOf(page("a"), page("b"));

		expect(unwrap(await source.pages.list({ language: "en", limit: 2 })).cursor).toBeNull();
		expect(shown(unwrap(await source.pages.list({ language: "en", cursor: "removed" })))).toEqual([
			"en:a",
			"en:b",
		]);
	});
});

describe("pages.search", () => {
	test("puts title matches first, then text matches", async () => {
		let source = sourceOf(
			page("a", { title: "A room", body: "A skeleton sleeps here." }),
			page("b", { title: "The skeleton king" }),
			page("c", { title: "Skeleton" }),
			page("d", { title: "Unrelated" }),
		);

		let hits = unwrap(await source.pages.search("skeleton", { language: "en" }));
		expect(shown(hits)).toEqual(["en:c", "en:b", "en:a"]);
		expect(hits.items[2]?.excerpt).toBe("A skeleton sleeps here.");
	});

	test("needs every word, ignores case and accents, and completes a word being typed", async () => {
		let source = sourceOf(page("a", { title: "Dragón", body: "Breathes fire in the caves." }));

		for (let query of ["dragon", "FIRE dra", "cav"]) {
			expect(unwrap(await source.pages.search(query, { language: "en" })).items).toHaveLength(1);
		}
		for (let query of ["dragon ice", "aves", "", "?!"]) {
			expect(unwrap(await source.pages.search(query, { language: "en" })).items).toHaveLength(0);
		}
	});

	test("finds words of Japanese text", async () => {
		let source = sourceOf(
			page("caves", { language: "ja", title: "洞窟", body: "骸骨が洞窟を守っている。" }),
		);

		for (let query of ["骸骨", "洞窟"]) {
			expect(shown(unwrap(await source.pages.search(query, { language: "ja" })))).toEqual([
				"ja:caves",
			]);
		}
	});

	test("never finds or shows spoiler text", async () => {
		let source = sourceOf(
			page("king", {
				title: "The king",
				body: "The king <spoiler>was a lich</spoiler> ruled long.",
			}),
			page("ending", { title: "The ending king", body: "Everyone leaves.", spoiler: true }),
		);

		expect(unwrap(await source.pages.search("lich", { language: "en" })).items).toEqual([]);
		let hits = unwrap(await source.pages.search("king", { language: "en" })).items;
		expect(hits.map((hit) => hit.excerpt)).toEqual(["", "The king ruled long."]);
	});

	test("puts the reader's language before untranslated pages", async () => {
		let source = sourceOf(
			page("lich", { title: "Final" }),
			page("caves", { language: "es", title: "Cuevas", body: "Al final." }),
		);

		expect(shown(unwrap(await source.pages.search("final", { language: "es" })))).toEqual([
			"es:caves",
			"en:lich",
		]);
	});

	test("cuts a long text around the match, at whole words", async () => {
		let filler = "stone ".repeat(100);
		let source = sourceOf(page("a", { body: `${filler}treasure ${filler}` }));

		let hit = unwrap(await source.pages.search("treasure", { language: "en" })).items[0];
		expect(hit?.excerpt).toMatch(/^…(stone )+treasure (stone )*stone…$/);
		expect(hit?.excerpt.length).toBeLessThan(200);
	});
});

describe("pages.linkingTo", () => {
	test("reads the text and the infobox", async () => {
		let source = sourceOf(
			page("caves", { title: "Caves", aliases: ["Caverns"], body: "Back to [[Caves#Top]]." }),
			page("a", { body: "In the [[caverns]]." }),
			page("b", {
				infobox: { groups: [{ rows: [{ id: "in", label: "In", value: "[[Caves]]" }] }] },
			}),
			page("c", { body: "The word Caves." }),
		);

		let list = unwrap(await source.pages.linkingTo("caves", { language: "en" }));
		expect(shown(list)).toEqual(["en:a", "en:b"]);
	});

	test("resolves a translation's links in its own language", async () => {
		let source = sourceOf(
			page("caves", { title: "Caves" }),
			page("caves", { title: "Cuevas", language: "es" }),
			page("lich", { title: "Lich", body: "None." }),
			page("lich", { title: "Lich", language: "es", body: "En las [[Cuevas]]." }),
		);

		expect(shown(unwrap(await source.pages.linkingTo("caves", { language: "es" })))).toEqual([
			"es:lich",
		]);
		expect(shown(unwrap(await source.pages.linkingTo("caves", { language: "en" })))).toEqual([]);
	});
});

describe("pages.random", () => {
	test("answers any page but spoilers", async () => {
		let source = sourceOf(page("a", { spoiler: true }), page("b"), page("-/category/x"));

		for (let attempt = 0; attempt < 20; attempt += 1) {
			expect(unwrap(await source.pages.random("es"))?.slug).toBe("b");
		}
	});

	test("answers null when there is none", async () => {
		expect(unwrap(await sourceOf().pages.random("en"))).toBeNull();
	});
});

describe("categories", () => {
	let source = sourceOf(
		page("lich", { categories: ["Enemies", "Bosses", "Enemies"] }),
		page("rat", { categories: ["Enemies"] }),
		page("rat", { language: "es", title: "Rata", categories: ["Enemies"] }),
	);

	test("counts each page once", async () => {
		expect(unwrap(await source.categories.list("es"))).toEqual([
			{ name: "Bosses", count: 1 },
			{ name: "Enemies", count: 2 },
		]);
	});

	test("counts no spoiler, nor names a category that only has them", async () => {
		let hiding = sourceOf(
			page("lich", { categories: ["Enemies", "Endings"], spoiler: true }),
			page("rat", { categories: ["Enemies"] }),
		);

		expect(unwrap(await hiding.categories.list("en"))).toEqual([{ name: "Enemies", count: 1 }]);
	});

	test("lists the pages in all of them", async () => {
		let options = { language: "es" };

		expect(shown(unwrap(await source.categories.pages(["Enemies"], options)))).toEqual([
			"en:lich",
			"es:rat",
		]);
		expect(shown(unwrap(await source.categories.pages(["Enemies", "Bosses"], options)))).toEqual([
			"en:lich",
		]);
		expect(shown(unwrap(await source.categories.pages(["Nope"], options)))).toEqual([]);
	});
});
