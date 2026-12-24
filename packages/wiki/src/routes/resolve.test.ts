/**
 * Tests for the address rules, each run with the wiki under a path and at the root, since the root is
 * where a prefix and a page are easiest to confuse.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { failure, isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createAddresses } from "../addresses.js";
import { WikiSourceError } from "../errors.js";

import type { Resolution } from "./lookup.js";

import { memorySource } from "./fixtures/memory-source.js";
import { resolve } from "./resolve.js";

describe.each(["/wiki", "/"])("mounted at %s", (base) => {
	let prefix = base === "/" ? "" : base;
	let addresses = createAddresses({ base, fallback: "en" });

	async function at(path: string): Promise<Resolution> {
		return unwrap(
			await resolve(`${prefix}${path}` || "/", {
				source: memorySource(),
				addresses,
				fallback: "en",
				translations: ["es", "ja"],
			}),
		);
	}

	function moved(path: string, permanent: boolean): Resolution {
		return { kind: "redirect", location: `${prefix}${path}` || "/", permanent };
	}

	test("answers the fallback page", async () => {
		expect(await at("/caves")).toMatchObject({
			kind: "page",
			language: "en",
			page: { title: "Caves", language: "en" },
			translations: ["en", "es"],
		});
	});

	test("answers a translated page", async () => {
		expect(await at("/es/caves")).toMatchObject({
			kind: "page",
			language: "es",
			page: { title: "Cuevas", language: "es" },
		});
	});

	test("shows the fallback text in the interface's language when untranslated", async () => {
		expect(await at("/es/enemies/skeleton")).toMatchObject({
			kind: "page",
			language: "es",
			page: { title: "Skeleton", language: "en" },
			translations: ["en"],
		});
	});

	test("misses a page in neither language, in the interface's language", async () => {
		expect(await at("/es/nope")).toEqual({
			kind: "missing",
			slug: "nope",
			language: "es",
			translations: [],
		});
	});

	test("misses a page that exists only in a translation, naming where it is", async () => {
		expect(await at("/mate")).toEqual({
			kind: "missing",
			slug: "mate",
			language: "en",
			translations: ["es"],
		});
		expect(await at("/ja/mate")).toMatchObject({
			kind: "missing",
			language: "ja",
			translations: ["es"],
		});
		expect(await at("/es/mate")).toMatchObject({ kind: "page", page: { title: "Mate" } });
	});

	test("redirects a language not configured to the fallback page for now", async () => {
		expect(await at("/pt/caves")).toEqual(moved("/caves", false));
		expect(await at("/pt-BR/enemies/skeleton")).toEqual(moved("/enemies/skeleton", false));
		expect(await at("/pt/skeletons")).toEqual(moved("/enemies/skeleton", false));
		expect(await at("/pt")).toEqual(moved("", false));
	});

	test("redirects the fallback language's own code, which has no prefix", async () => {
		expect(await at("/en/caves")).toEqual(moved("/caves", false));
	});

	test("misses a page that does not exist under a language not configured", async () => {
		expect(await at("/pt/nope")).toMatchObject({ kind: "missing", language: "en" });
		expect(await at("/pt/mate")).toMatchObject({ kind: "missing", language: "en" });
	});

	test("answers a page in a folder that looks like a language", async () => {
		expect(await at("/ai/tips")).toMatchObject({ kind: "page", page: { slug: "ai/tips" } });
		expect(await at("/fr/tips")).toMatchObject({ kind: "page", page: { slug: "fr/tips" } });
	});

	test("treats a folder that is no language as part of the address", async () => {
		expect(await at("/npc/caves")).toMatchObject({ kind: "missing", slug: "npc/caves" });
	});

	test("redirects the other names of a page, keeping the language", async () => {
		expect(await at("/skeletons")).toEqual(moved("/enemies/skeleton", true));
		expect(await at("/es/skeletons")).toEqual(moved("/es/enemies/skeleton", true));
		expect(await at("/es/grutas")).toEqual(moved("/es/caves", true));
		expect(await at("/grutas")).toMatchObject({ kind: "missing" });
	});

	test("opens the home page at the root of each language", async () => {
		expect(await at("")).toMatchObject({ kind: "page", language: "en", page: { slug: "home" } });
		expect(await at("/es")).toMatchObject({ kind: "page", language: "es", page: { slug: "home" } });
	});

	test("redirects the home page's slug and title to its address", async () => {
		expect(await at("/home")).toEqual(moved("", true));
		expect(await at("/es/home")).toEqual(moved("/es", true));
		expect(await at("/Welcome")).toEqual(moved("", true));
	});

	test("answers the tools in each language", async () => {
		for (let tool of ["search", "index", "random"]) {
			expect(await at(`/-/${tool}`)).toEqual({ kind: tool, language: "en" });
			expect(await at(`/es/-/${tool}`)).toEqual({ kind: tool, language: "es" });
			expect(await at(`/pt/-/${tool}`)).toEqual(moved(`/-/${tool}`, false));
			expect(await at(`/ES/-/${tool}/`)).toMatchObject({ kind: "redirect", permanent: true });
		}
	});

	test("misses a tool that does not exist, or that lacks what it is about", async () => {
		for (let path of ["/-", "/-/nope", "/-/search/more", "/-/category", "/-/links"]) {
			for (let language of ["", "/es", "/pt"]) {
				expect(await at(language + path)).toMatchObject({ kind: "missing", translations: [] });
			}
		}
	});

	test("answers what links to a page that exists", async () => {
		expect(await at("/es/-/links/caves")).toMatchObject({
			kind: "links",
			language: "es",
			page: { title: "Cuevas" },
			translations: ["en", "es"],
		});
		expect(await at("/es/-/links/enemies/skeleton")).toMatchObject({
			kind: "links",
			page: { title: "Skeleton" },
		});
		expect(await at("/-/links/home")).toMatchObject({ kind: "links" });
		expect(await at("/-/links/caverns")).toEqual(moved("/-/links/caves", true));
		expect(await at("/pt/-/links/caverns")).toEqual(moved("/-/links/caves", false));
	});

	test("misses what links to a page that does not exist", async () => {
		expect(await at("/-/links/nope")).toMatchObject({ kind: "missing", slug: "nope" });
		expect(await at("/-/links/mate")).toMatchObject({ kind: "missing", translations: ["es"] });
		expect(await at("/-/links/-/search")).toMatchObject({ kind: "missing", slug: null });
		expect(await at("/pt/-/links/nope")).toMatchObject({ kind: "missing" });
	});

	test("redirects to one spelling of an address", async () => {
		expect(await at("/caves/")).toEqual(moved("/caves", true));
		expect(await at("//enemies//skeleton")).toEqual(moved("/enemies/skeleton", true));
		expect(await at("/ES/caves")).toEqual(moved("/es/caves", true));
	});

	test("decodes an address, and misses one wrongly encoded", async () => {
		expect(await at("/caf%C3%A9")).toMatchObject({ kind: "page", page: { slug: "café" } });
		expect(await at("/%E0%A4%A")).toMatchObject({ kind: "missing", slug: null });
		expect(await at("/enemies%2Fskeleton")).toMatchObject({ kind: "missing", slug: null });
	});
});

test("never redirects to another site", async () => {
	let resolved = await resolve("//evil.com/", {
		source: memorySource(),
		addresses: createAddresses({ base: "/", fallback: "en" }),
		fallback: "en",
		translations: [],
	});

	expect(unwrap(resolved)).toMatchObject({ location: "/evil.com" });
});

test("returns the failure of the source", async () => {
	let source = memorySource();
	source.pages.translations = async () => failure(new WikiSourceError("offline"));
	let resolved = await resolve("/caves", {
		source,
		addresses: createAddresses({ base: "/", fallback: "en" }),
		fallback: "en",
		translations: [],
	});

	expect(isFailure(resolved) && resolved.error.message).toBe("offline");
});
