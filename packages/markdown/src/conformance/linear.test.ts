/**
 * Holds the parser linear on the inputs that make a careless one quadratic, by how its
 * time grows against its source rather than by a budget: each shape parses at two sizes
 * on one machine, so the ratio holds on a fast laptop and a loaded CI runner alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { Markdown } from "../index.js";

/** How many times the second input repeats the shape the first one holds. */
const GROWTH = 8;

/**
 * How much faster than its source the time may grow: a linear parser's time grows as
 * its source does, a quadratic one's by {@link GROWTH} times more, and the margin
 * between absorbs a collection landing in one run.
 */
const MAX_SLOWDOWN = 3;

/**
 * How many more times a shape is measured after a slow reading. Other test files
 * share the machine, so one reading can land on their work; a quadratic shape
 * misses on every reading, by about {@link GROWTH} times the limit.
 */
const RETRIES = 2;

/** One shape, built at any size `n`, with the size its smaller run starts from. */
interface Shape {
	name: string;
	build: (n: number) => string;
	n: number;
}

/** A list whose items nest one level deeper on every line, up to `n` levels. */
function nestedLists(n: number): string {
	let lines: string[] = [];
	for (let depth = 0; depth < n; depth++) lines.push(`${" ".repeat(depth * 2)}* a`);
	return lines.join("\n");
}

const SHAPES: Shape[] = [
	{
		name: "nested strong emphasis",
		build: (n) => `${"*a **a ".repeat(n)}b${" a** a*".repeat(n)}`,
		n: 2_000,
	},
	{ name: "emphasis openers with no closers", build: (n) => "_a ".repeat(n), n: 4_000 },
	{ name: "emphasis closers with no openers", build: (n) => "a_ ".repeat(n), n: 4_000 },
	{ name: "a long run of one delimiter", build: (n) => `a${"*".repeat(n)}b`, n: 20_000 },
	{ name: "mismatched emphasis", build: (n) => "*a_ ".repeat(n), n: 4_000 },
	{
		name: "openers then closers across a link",
		build: (n) => `${"*a ".repeat(n)}[b](c)${" d*".repeat(n)}`,
		n: 2_000,
	},
	{ name: "link openers with no closers", build: (n) => "[a".repeat(n), n: 4_000 },
	{ name: "link closers with no openers", build: (n) => "a]".repeat(n), n: 4_000 },
	{ name: "nested brackets", build: (n) => `${"[".repeat(n)}a${"]".repeat(n)}`, n: 4_000 },
	{ name: "the pattern [ (]( repeated", build: (n) => "[ (](".repeat(n), n: 2_000 },
	{ name: "the pattern ![[]() repeated", build: (n) => "![[]()".repeat(n), n: 2_000 },
	{ name: "unclosed link destinations", build: (n) => "[a](b".repeat(n), n: 2_000 },
	{ name: "backticks after every word", build: (n) => "a` ".repeat(n), n: 4_000 },
	{ name: "nested block quotes", build: (n) => `${"> ".repeat(n)}a`, n: 2_000 },
	{ name: "deeply nested lists", build: nestedLists, n: 200 },
	{ name: "a paragraph of many lines", build: (n) => "a *b* c\n".repeat(n), n: 4_000 },
	{
		name: "literal autolinks in prose",
		build: (n) => "see www.a.com and http://a.b/c ".repeat(n),
		n: 1_000,
	},
	{ name: "autolink schemes after parentheses", build: (n) => "(http://a".repeat(n), n: 2_000 },
	{ name: "autolink schemes after asterisks", build: (n) => "*http://x".repeat(n), n: 2_000 },
	{
		name: "an autolink before closing parentheses",
		build: (n) => `http://a.b${")".repeat(n)}`,
		n: 20_000,
	},
	{ name: "an autolink before entities", build: (n) => `http://a.b${"&amp;".repeat(n)}`, n: 4_000 },
	{ name: "www hosts joined by underscores", build: (n) => "_www.a_".repeat(n), n: 2_000 },
	{ name: "www hosts with empty labels", build: (n) => "(www.a..".repeat(n), n: 2_000 },
	{
		name: "www hosts before closing parentheses",
		build: (n) => `${"(www.a_".repeat(n)}${")".repeat(n * 2)}`,
		n: 2_000,
	},
	{
		name: "www hosts before a long last label",
		build: (n) => `${"_www.a_".repeat(n)}${"b".repeat(n * 4)}.c`,
		n: 2_000,
	},
	{
		name: "www hosts before trailing punctuation",
		build: (n) => `${"_www.a_".repeat(n)}${"!".repeat(n * 4)}`,
		n: 2_000,
	},
	{ name: "email domains ending in dots", build: (n) => "a@b.".repeat(n), n: 4_000 },
];

/**
 * The fastest of a few parses, which is the run a stray collection or scheduler pause
 * touched least.
 *
 * @param source - The document to parse
 * @returns Milliseconds the quickest parse took
 */
function fastestParse(source: string): number {
	let fastest = Number.POSITIVE_INFINITY;
	for (let attempt = 0; attempt < 5; attempt++) {
		let started = performance.now();
		let result = Markdown.parse(source);
		let elapsed = performance.now() - started;
		expect(isFailure(result)).toBe(false);
		fastest = Math.min(fastest, elapsed);
	}
	return fastest;
}

describe("pathological inputs scale linearly", () => {
	test.each(SHAPES)("$name", { timeout: 30_000, retry: RETRIES }, ({ build, n }) => {
		let smaller = build(n);
		let larger = build(n * GROWTH);
		fastestParse(smaller);
		let small = fastestParse(smaller);
		let large = fastestParse(larger);
		let slowdown = large / Math.max(small, 0.05) / (larger.length / smaller.length);

		expect(slowdown, `${small.toFixed(2)}ms grew to ${large.toFixed(2)}ms`).toBeLessThan(
			MAX_SLOWDOWN,
		);
	});
});
