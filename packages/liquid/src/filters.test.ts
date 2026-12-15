/**
 * Holds the standard filters whose hot paths were rewritten to the output of their earlier,
 * regular-expression forms, kept here as references: escaping, `truncatewords`,
 * `newline_to_br`, `strip_html` and the decimal arithmetic, over a generated corpus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import { Liquid, Markup, STANDARD_FILTERS } from "./index.js";

/** The characters `escape` replaces, with the reference entities. */
const ENTITIES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;",
};

/** Pieces the corpus strings are built from: every character a rewritten scan branches on. */
const PIECES = [
	"a",
	"word",
	" ",
	"  ",
	"\t",
	"\n",
	"\r",
	"\r\n",
	"\v",
	"\f",
	"&",
	"<",
	">",
	'"',
	"'",
	"<p>",
	"</p>",
	"<script>x</script>",
	"<SCRIPT>",
	"</Script>",
	"<style a>",
	"</style>",
	"<!--",
	"-->",
	"<s>",
	"<!x>",
	"é",
	"😀",
];

/** Every string of up to three pieces, then longer ones built by a fixed sequence. */
function corpus(): string[] {
	let strings = [""];
	for (let a of PIECES) {
		strings.push(a);
		for (let b of PIECES) {
			strings.push(a + b);
			for (let c of ["", " ", "\n", "<", "&"]) strings.push(a + c + b + c);
		}
	}
	let seed = 7;
	for (let index = 0; index < 2_000; index++) {
		let text = "";
		let length = index % 40;
		for (let piece = 0; piece < length; piece++) {
			seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
			text += PIECES[seed % PIECES.length];
		}
		strings.push(text);
	}
	return strings;
}

/** The corpus, built once. */
const CORPUS = corpus();

/** Calls a standard filter. */
function filter(name: string, input: unknown, args: unknown[] = []): unknown {
	return STANDARD_FILTERS[name]!(input, args, {});
}

/** The previous `truncatewords`: split on whitespace, drop empty words, join the first ones. */
function referenceTruncatewords(text: string, count: number, tail = "..."): string {
	let words = text.split(/[ \t\n\r\f\v]+/).filter(Boolean);
	let size = Math.max(1, count);
	if (words.length <= size) return text;
	return words.slice(0, size).join(" ") + tail;
}

/** The previous `newline_to_br` segments: split on `\r?\n`, a `<br />` between lines. */
function referenceNewlines(text: string): Liquid.Segment[] {
	let segments: Liquid.Segment[] = [];
	text.split(/\r?\n/).forEach((line, index) => {
		if (index > 0) segments.push({ type: "markup", text: "<br />\n" });
		if (line) segments.push({ type: "value", text: line, value: line });
	});
	return segments;
}

/** The previous `strip_html`: lowercase once, drop closed blocks, then every tag. */
function referenceStripHtml(text: string): string {
	let blocks: [string, string][] = [
		["<script", "</script>"],
		["<style", "</style>"],
		["<!--", "-->"],
	];
	let lower = text.toLowerCase();
	let missing = new Set<string>();
	let out = "";
	let at = 0;
	let open = text.indexOf("<");
	while (open !== -1) {
		let block = blocks.find(
			([start, close]) => lower.startsWith(start, open) && !missing.has(close),
		);
		let end = block ? lower.indexOf(block[1], open + block[0].length) : -1;
		if (block && end === -1) missing.add(block[1]);
		if (block && end !== -1) {
			out += text.slice(at, open);
			at = end + block[1].length;
		}
		open = text.indexOf("<", Math.max(at, open + 1));
	}
	let rest = out + text.slice(at);
	let stripped = "";
	at = 0;
	open = rest.indexOf("<");
	while (open !== -1) {
		let close = rest.indexOf(">", open + 1);
		if (close === -1) break;
		stripped += rest.slice(at, open);
		at = close + 1;
		open = rest.indexOf("<", at);
	}
	return stripped + rest.slice(at);
}

describe("escape", () => {
	test("writes what a regular expression replace writes, for every corpus string", () => {
		for (let text of CORPUS) {
			let escaped = filter("escape", text);
			expect(escaped).toBeInstanceOf(Markup);
			expect((escaped as Markup).html).toBe(text.replace(/[&<>"']/g, (char) => ENTITIES[char]!));
		}
	});

	test("returns a text with nothing to escape unchanged", () => {
		expect((filter("escape", "plain words") as Markup).html).toBe("plain words");
	});
});

describe("truncatewords", () => {
	test("keeps the first words as splitting on whitespace did, for every count", () => {
		for (let text of CORPUS) {
			for (let count of [1, 2, 3, 5, 15]) {
				expect(filter("truncatewords", text, [count])).toBe(referenceTruncatewords(text, count));
			}
		}
	});

	test("reads a fractional count as its whole part, and a count below one as one", () => {
		let text = "one two three four";
		expect(filter("truncatewords", text, [2.5])).toBe("one two...");
		expect(filter("truncatewords", text, [3.9, "!"])).toBe("one two three!");
		expect(filter("truncatewords", text, [0])).toBe("one...");
		expect(filter("truncatewords", text, [-4])).toBe("one...");
		expect(filter("truncatewords", "one two", [2.5])).toBe("one two");
		expect(filter("truncatewords", " \t one  two \n", [2])).toBe(" \t one  two \n");
	});
});

describe("newline_to_br", () => {
	test("cuts lines as splitting on \\r?\\n did, for every corpus string", () => {
		for (let text of CORPUS) {
			let captured = filter("newline_to_br", text) as { segments: Liquid.Segment[] };
			expect(captured.segments).toEqual(referenceNewlines(text));
		}
	});
});

describe("strip_html", () => {
	test("removes what the lowercasing pass removed, for every corpus string", () => {
		for (let text of CORPUS) expect(filter("strip_html", text)).toBe(referenceStripHtml(text));
	});
});

/** The previous decimal places: read off the number's printed form, `null` in exponent form. */
function referenceDecimals(value: number): number | null {
	let text = String(value);
	if (text.includes("e")) return null;
	let point = text.indexOf(".");
	return point === -1 ? 0 : text.length - point - 1;
}

/** The previous rounding of a result to its operands' places, always through `toFixed`. */
function referenceDecimal(result: number, places: number | null): number {
	if (places === null || places > 20 || !Number.isFinite(result)) return result;
	return Number(result.toFixed(places));
}

/** The previous places of a sum or difference: the wider operand's. */
function referenceWidest(a: number, b: number): number | null {
	let left = referenceDecimals(a);
	let right = referenceDecimals(b);
	return left === null || right === null ? null : Math.max(left, right);
}

describe("decimal arithmetic", () => {
	/** Operands across integers, decimals, -0, exponent forms and the edge of 1e21. */
	const NUMBERS = [0, -0, 1, -1, 7, 100, 0.1, 0.2, 0.991, 1.5, -2.25, 1e20, 1e21, 1e-7, 123.456];

	test("rounds as reading places off the printed number did, for every pair of operands", () => {
		for (let a of NUMBERS) {
			for (let b of NUMBERS) {
				let places = referenceDecimals(a);
				let more = referenceDecimals(b);
				expect(
					Object.is(
						filter("times", a, [b]),
						referenceDecimal(a * b, places === null || more === null ? null : places + more),
					),
				).toBe(true);
				expect(
					Object.is(filter("plus", a, [b]), referenceDecimal(a + b, referenceWidest(a, b))),
				).toBe(true);
				expect(
					Object.is(filter("minus", a, [b]), referenceDecimal(a - b, referenceWidest(a, b))),
				).toBe(true);
			}
		}
	});
});
