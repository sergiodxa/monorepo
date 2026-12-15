/**
 * Tests the package's own contract: alias resolution, the shape a language with
 * no grammar comes back as, the markup form's escaping, and the properties
 * every registered grammar has to hold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { repositoryFiles, splices, testLiterals } from "./fixtures/corpus.js";

import { highlight, languages, normalizeLanguage, tokenize } from "./index.js";

const SAMPLE = 'let a = "b"; // c\n<x y="z">\n- d\n@e f(1)\n#g\n';

describe("normalizeLanguage", () => {
	test("follows an alias to the grammar that serves it", () => {
		expect(normalizeLanguage("ts")).toBe("typescript");
		expect(normalizeLanguage("YML")).toBe("yaml");
		expect(normalizeLanguage("jsonc")).toBe("json");
		expect(normalizeLanguage("gql")).toBe("graphql");
		expect(normalizeLanguage("svg")).toBe("html");
	});

	test("sends the names that mean unhighlighted to plain", () => {
		for (let name of ["text", "txt", "plaintext", "dotenv", "env"]) {
			expect(normalizeLanguage(name)).toBe("plain");
		}
	});

	test("returns an unknown language unchanged", () => {
		expect(normalizeLanguage("HCL")).toBe("hcl");
	});

	/**
	 * A lookup that reached the prototype would resolve `constructor` to a
	 * function and hand it on as a language name.
	 */
	test("resolves only the table's own entries", () => {
		expect(normalizeLanguage("constructor")).toBe("constructor");
		expect(normalizeLanguage("toString")).toBe("tostring");
	});
});

describe("tokenize", () => {
	test("returns one plain token for a language with no grammar", () => {
		expect(tokenize("resource {}", "hcl")).toEqual([{ type: "plain", value: "resource {}" }]);
	});

	test("returns nothing for empty source", () => {
		expect(tokenize("", "typescript")).toEqual([]);
		expect(tokenize("", "hcl")).toEqual([]);
	});

	test("keeps values raw, leaving escaping to whoever renders markup", () => {
		let tokens = tokenize('let a = "<b>&c</b>";', "typescript");

		expect(tokens.map((token) => token.value).join("")).toBe('let a = "<b>&c</b>";');
	});

	test("covers the input exactly once, in every registered language", () => {
		let lost = Object.keys(languages).filter(
			(language) =>
				tokenize(SAMPLE, language)
					.map((token) => token.value)
					.join("") !== SAMPLE,
		);

		expect(lost).toEqual([]);
	});

	test("resolves the language through its aliases", () => {
		expect(tokenize("let x", "ts")).toEqual(tokenize("let x", "typescript"));
	});
});

describe("highlight", () => {
	test("wraps every painted run in a token span", () => {
		expect(highlight("let x", "typescript")).toBe('<span class="token keyword">let</span> x');
	});

	test("escapes what it writes, painted or not", () => {
		expect(highlight("<b>&</b>", "hcl")).toBe("&lt;b&gt;&amp;&lt;/b&gt;");
		expect(highlight('"<b>"', "typescript")).toBe(
			'<span class="token string">&quot;&lt;b&gt;&quot;</span>'.replaceAll("&quot;", '"'),
		);
	});

	/**
	 * The markup the first release wrote, built the slow way: every token escaped with three
	 * replacements and wrapped in a span unless it is plain.
	 */
	function referenceMarkup(code: string, language: string): string {
		return tokenize(code, language)
			.map((token) => {
				let value = token.value
					.replaceAll("&", "&amp;")
					.replaceAll("<", "&lt;")
					.replaceAll(">", "&gt;");
				return token.type === "plain" ? value : `<span class="token ${token.type}">${value}</span>`;
			})
			.join("");
	}

	test("writes the reference markup for every corpus sample in every grammar", () => {
		let literals = testLiterals();
		let samples = [...literals, ...repositoryFiles(), ...splices(literals, 200)];
		let names = [...Object.keys(languages), "unknown"];
		let differing: string[] = [];

		for (let sample of samples) {
			for (let name of sample.language ? [sample.language] : names) {
				if (highlight(sample.code, name) !== referenceMarkup(sample.code, name)) {
					differing.push(`${sample.name} as ${name}`);
				}
			}
		}

		expect(differing).toEqual([]);
	});

	test("escapes every ampersand and angle bracket, however many a run holds", () => {
		let code = "&&<<>>\"'&amp;&lt;<!---->";
		for (let name of [...Object.keys(languages), "unknown"]) {
			expect(highlight(code, name)).toBe(referenceMarkup(code, name));
			expect(highlight(code, name).replaceAll(/<\/?span[^>]*>/g, "")).toBe(
				"&amp;&amp;&lt;&lt;&gt;&gt;\"'&amp;amp;&amp;lt;&lt;!----&gt;",
			);
		}
	});

	test("leaves no markup a renderer could execute", () => {
		let markup = highlight('let a = "<img src=x onerror=alert(1)>";', "typescript");

		expect(markup).not.toContain("<img");
		expect(markup).toContain("&lt;img");
	});
});
