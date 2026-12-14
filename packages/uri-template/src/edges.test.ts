/**
 * Pins the exact output of expansion and parsing at the edges the uritemplate-test suite leaves
 * open: every ASCII character under each encoding, lone surrogates, prefixes over astral
 * characters, value coercion, and where each malformed template fails.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Variables } from "./expand.js";

import { expand, UriTemplate } from "./uri-template.js";

/** Every ASCII character, NUL to DEL. */
const ASCII = Array.from({ length: 128 }, (_, code) => String.fromCharCode(code)).join("");

/** Control characters 0x00–0x1F and space, as every operator encodes them. */
const CONTROLS =
	"%00%01%02%03%04%05%06%07%08%09%0A%0B%0C%0D%0E%0F%10%11%12%13%14%15%16%17%18%19%1A%1B%1C%1D%1E%1F%20";

/** Template, values and the exact expansion. */
const EXPANSIONS: [string, Variables, string][] = [
	[
		"{v}",
		{ v: ASCII },
		`${CONTROLS}%21%22%23%24%25%26%27%28%29%2A%2B%2C-.%2F0123456789%3A%3B%3C%3D%3E%3F%40ABCDEFGHIJKLMNOPQRSTUVWXYZ%5B%5C%5D%5E_%60abcdefghijklmnopqrstuvwxyz%7B%7C%7D~%7F`,
	],
	[
		"{+v}",
		{ v: ASCII },
		`${CONTROLS}!%22#$%25&'()*+,-./0123456789:;%3C=%3E?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[%5C]%5E_%60abcdefghijklmnopqrstuvwxyz%7B%7C%7D~%7F`,
	],
	[
		"{#v}",
		{ v: ASCII },
		`#${CONTROLS}!%22#$%25&'()*+,-./0123456789:;%3C=%3E?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[%5C]%5E_%60abcdefghijklmnopqrstuvwxyz%7B%7C%7D~%7F`,
	],
	["{v}", { v: "é日😀\uD800x\uDC00" }, "%C3%A9%E6%97%A5%F0%9F%98%80%EF%BF%BDx%EF%BF%BD"],
	["{+v}", { v: "é日😀\uD800x\uDC00" }, "%C3%A9%E6%97%A5%F0%9F%98%80%EF%BF%BDx%EF%BF%BD"],
	["{+v}", { v: "%41%4g%%2F%e2%82%ac" }, "%41%254g%25%2F%e2%82%ac"],
	["{+v}", { v: "a%" }, "a%25"],
	["{+v}", { v: "a%4" }, "a%254"],
	["{v:3}", { v: "😀😀😀😀" }, "%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80"],
	["{v:2}", { v: "a\uD800b" }, "a%EF%BF%BD"],
	["{v:10}", { v: "short" }, "short"],
	["{v:3}", { v: "abc" }, "abc"],
	["{v,w}", { v: 1.5, w: false }, "1.5,false"],
	["{?l}", { l: [1, true, "a b"] }, "?l=1,true,a%20b"],
	[
		"{?p*}",
		{
			p: [
				["b", 1],
				["a", "x y"],
			],
		},
		"?b=1&a=x%20y",
	],
	["{;p*}", { p: { k: "", j: "v" } }, ";k;j=v"],
	["{;l*}", { l: ["", "a"] }, ";l;l=a"],
	["{&l*}", { l: ["", "a"] }, "&l=&l=a"],
	["{.p}", { p: { "a b": "c,d" } }, ".a%20b,c%2Cd"],
	["{/l*}", { l: ["a/b", "c"] }, "/a%2Fb/c"],
	["{#p*}", { p: { "a/b": "c d" } }, "#a/b=c%20d"],
	["{?a,b,c}", { b: null, c: [] }, ""],
	["{?a,b}", { a: {}, b: "" }, "?b="],
	["{toString}", {}, ""],
	["{v}", { v: [["a", 1], "b"] as never }, "a%2C1,b"],
	["x{v}y{w}z", { w: "W" }, "xyWz"],
];

/** Malformed templates and the offset each failure points at. */
const FAILURES: [string, number][] = [
	["{", 1],
	["{}", 1],
	["{=a}", 1],
	["{a b}", 2],
	["{a:0}", 3],
	["{a:10000}", 7],
	["{a.}", 2],
	["{.a..b}", 3],
	["a b", 1],
	["%zz{a}", 0],
	["{a*:3}", 3],
	["{a,}", 3],
	["x\uD800", 1],
	["{%2}", 1],
	["{a}{", 4],
	["<{a}>", 0],
];

describe("expansion edges", () => {
	test.each(EXPANSIONS)("%s with %j", (source, variables, expected) => {
		expect(unwrap(expand(source, variables))).toBe(expected);
	});

	test("inherited properties are undefined", () => {
		let variables = Object.create({ v: "inherited" }) as Variables;
		expect(unwrap(expand("{v}", variables))).toBe("");
	});

	test("a prefix on a list or object fails at its expression", () => {
		let result = expand("ab{v:2}", { v: ["x"] });
		expect(isFailure(result) && result.error.offset).toBe(2);
	});
});

describe("parse edges", () => {
	test.each(FAILURES)("%j fails at %i", (source, offset) => {
		let result = UriTemplate.parse(source);
		expect(isFailure(result) && result.error.offset).toBe(offset);
	});

	test("keeps dotted and percent-encoded names, prefixes and literal encoding", () => {
		expect(unwrap(UriTemplate.parse("café/{a.b%41_c}{?x:9999,y*}")).parts).toEqual([
			"caf%C3%A9/",
			{ operator: "", variables: [{ name: "a.b%41_c", prefix: null, explode: false }], offset: 5 },
			{
				operator: "?",
				variables: [
					{ name: "x", prefix: 9999, explode: false },
					{ name: "y", prefix: null, explode: true },
				],
				offset: 15,
			},
		]);
		expect(unwrap(UriTemplate.parse("%2F{+a}")).parts).toEqual([
			"%2F",
			{ operator: "+", variables: [{ name: "a", prefix: null, explode: false }], offset: 3 },
		]);
	});
});
