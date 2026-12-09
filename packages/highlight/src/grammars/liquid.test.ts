/**
 * Tests the Liquid grammar: output and tags with their trim markers, the
 * expressions inside them, the comment and raw bodies, the `liquid` tag's
 * lines, and the markup around all of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { tokenize } from "../index.js";
import { scan } from "../lexer.js";

import { liquid } from "./liquid.js";

describe("liquid", () => {
	test("is registered under its name", () => {
		expect(tokenize("{{ x }}", "liquid")).toEqual(scan("{{ x }}", liquid));
		expect(tokenize("{{ x }}", "Liquid")).toContainEqual({ type: "variable", value: "x" });
	});

	test("covers a template exactly", () => {
		let code = "<p>{{ product.title | upcase }}</p>\n";
		let tokens = scan(code, liquid);

		expect(tokens.map((token) => token.value).join("")).toBe(code);

		expect(tokens).toEqual([
			{ type: "punctuation", value: "<" },
			{ type: "tag", value: "p" },
			{ type: "punctuation", value: ">{{" },
			{ type: "plain", value: " " },
			{ type: "variable", value: "product" },
			{ type: "punctuation", value: "." },
			{ type: "property", value: "title" },
			{ type: "plain", value: " " },
			{ type: "operator", value: "|" },
			{ type: "plain", value: " " },
			{ type: "function", value: "upcase" },
			{ type: "plain", value: " " },
			{ type: "punctuation", value: "}}</" },
			{ type: "tag", value: "p" },
			{ type: "punctuation", value: ">" },
			{ type: "plain", value: "\n" },
		]);
	});

	test("paints the trim markers as part of their delimiters", () => {
		let tokens = scan("{{- name -}}{%- if x -%}{%- endif -%}", liquid);

		expect(tokens.filter((token) => token.type === "punctuation")).toEqual([
			{ type: "punctuation", value: "{{-" },
			{ type: "punctuation", value: "-}}{%-" },
			{ type: "punctuation", value: "-%}{%-" },
			{ type: "punctuation", value: "-%}" },
		]);
		expect(tokens).toContainEqual({ type: "variable", value: "name" });
	});

	test("keeps a trim marker off a name written against it", () => {
		let tokens = scan("{{ handle-}}", liquid);

		expect(tokens).toContainEqual({ type: "variable", value: "handle" });
		expect(tokens).toContainEqual({ type: "punctuation", value: "-}}" });
	});

	test("paints the first word of a tag as its name", () => {
		let code =
			"{% if a %}{% elsif b %}{% else %}{% endif %}{% unless c %}{% endunless %}{% case d %}{% when 1 %}{% endcase %}{% cycle 'x', 'y' %}{% tablerow t in ts %}{% endtablerow %}{% increment n %}{% decrement n %}{% ifchanged %}{% endifchanged %}{% break %}{% continue %}{% paginate items by 5 %}";
		let tokens = scan(code, liquid);

		expect(tokens.filter((token) => token.type === "keyword").map((token) => token.value)).toEqual([
			"if",
			"elsif",
			"else",
			"endif",
			"unless",
			"endunless",
			"case",
			"when",
			"endcase",
			"cycle",
			"tablerow",
			"endtablerow",
			"increment",
			"decrement",
			"ifchanged",
			"endifchanged",
			"break",
			"continue",
			"paginate",
		]);
	});

	test("paints the words a tag's markup is built from", () => {
		let tokens = scan(
			"{% for item in (1..5) reversed limit: 2 %}{% render 'card' with item as product %}{% endfor %}",
			liquid,
		);

		expect(tokens).toContainEqual({ type: "keyword", value: "for" });
		expect(tokens).toContainEqual({ type: "operator", value: "in" });
		expect(tokens).toContainEqual({ type: "keyword", value: "reversed" });
		expect(tokens).toContainEqual({ type: "property", value: "limit" });
		expect(tokens).toContainEqual({ type: "keyword", value: "render" });
		expect(tokens).toContainEqual({ type: "string", value: "'card'" });
		expect(tokens).toContainEqual({ type: "keyword", value: "with" });
		expect(tokens).toContainEqual({ type: "keyword", value: "as" });
		expect(tokens).toContainEqual({ type: "keyword", value: "endfor" });
	});

	test("paints a range as numbers between dots", () => {
		let tokens = scan("{% for i in (1..5) %}", liquid);

		expect(tokens).toEqual([
			{ type: "punctuation", value: "{%" },
			{ type: "plain", value: " " },
			{ type: "keyword", value: "for" },
			{ type: "plain", value: " " },
			{ type: "variable", value: "i" },
			{ type: "plain", value: " " },
			{ type: "operator", value: "in" },
			{ type: "plain", value: " " },
			{ type: "punctuation", value: "(" },
			{ type: "number", value: "1" },
			{ type: "punctuation", value: ".." },
			{ type: "number", value: "5" },
			{ type: "punctuation", value: ")" },
			{ type: "plain", value: " " },
			{ type: "punctuation", value: "%}" },
		]);
	});

	test("paints filters and the arguments after their colon", () => {
		let tokens = scan(
			'{{ title | truncate: 20, "…" | default: fallback, allow_false: true }}',
			liquid,
		);

		expect(tokens.filter((token) => token.type === "function").map((token) => token.value)).toEqual(
			["truncate", "default"],
		);
		expect(tokens).toContainEqual({ type: "number", value: "20" });
		expect(tokens).toContainEqual({ type: "string", value: '"…"' });
		expect(tokens).toContainEqual({ type: "variable", value: "fallback" });
		expect(tokens).toContainEqual({ type: "property", value: "allow_false" });
		expect(tokens).toContainEqual({ type: "boolean", value: "true" });
	});

	test("paints comparisons and the words that join them", () => {
		let tokens = scan(
			"{% if a == 1 and b != 2 or c contains 'x' %}{% if d < 1 or d > 2 or d <= 3 or d >= 4 or d <> 5 %}",
			liquid,
		);

		expect(tokens.filter((token) => token.type === "operator").map((token) => token.value)).toEqual(
			["==", "and", "!=", "or", "contains", "<", "or", ">", "or", "<=", "or", ">=", "or", "<>"],
		);
	});

	test("paints the literal values", () => {
		let tokens = scan(
			"{{ true }}{{ false }}{{ nil }}{{ empty }}{{ blank }}{{ -1.5 }}{{ 'a' }}{{ \"b\" }}",
			liquid,
		);

		expect(tokens).toContainEqual({ type: "boolean", value: "true" });
		expect(tokens).toContainEqual({ type: "boolean", value: "false" });
		expect(tokens).toContainEqual({ type: "constant", value: "nil" });
		expect(tokens).toContainEqual({ type: "constant", value: "empty" });
		expect(tokens).toContainEqual({ type: "constant", value: "blank" });
		expect(tokens).toContainEqual({ type: "number", value: "-1.5" });
		expect(tokens).toContainEqual({ type: "string", value: "'a'" });
		expect(tokens).toContainEqual({ type: "string", value: '"b"' });
	});

	test("paints a variable path through dots and brackets", () => {
		let tokens = scan('{{ site.pages[0]["title"].size }}', liquid);

		expect(tokens.filter((token) => token.type !== "plain")).toEqual([
			{ type: "punctuation", value: "{{" },
			{ type: "variable", value: "site" },
			{ type: "punctuation", value: "." },
			{ type: "property", value: "pages" },
			{ type: "punctuation", value: "[" },
			{ type: "number", value: "0" },
			{ type: "punctuation", value: "][" },
			{ type: "string", value: '"title"' },
			{ type: "punctuation", value: "]." },
			{ type: "property", value: "size" },
			{ type: "punctuation", value: "}}" },
		]);
	});

	test("leaves a word that only starts with an operator a name", () => {
		let tokens = scan("{{ index | android }}{{ order.nil }}", liquid);

		expect(tokens).toContainEqual({ type: "variable", value: "index" });
		expect(tokens).toContainEqual({ type: "function", value: "android" });
		expect(tokens).toContainEqual({ type: "property", value: "nil" });
	});

	test("paints an assignment and a capture", () => {
		let tokens = scan("{% assign x = 1 %}{% capture y %}hi{% endcapture %}", liquid);

		expect(tokens).toContainEqual({ type: "keyword", value: "assign" });
		expect(tokens).toContainEqual({ type: "operator", value: "=" });
		expect(tokens).toContainEqual({ type: "keyword", value: "capture" });
		expect(tokens).toContainEqual({ type: "plain", value: "hi" });
		expect(tokens).toContainEqual({ type: "keyword", value: "endcapture" });
	});

	test("paints a block comment whole, with what it hides", () => {
		let code = "{% comment %}<b>{{ x }}</b>{% endcomment %}<i>";
		let tokens = scan(code, liquid);

		expect(tokens[0]).toEqual({
			type: "comment",
			value: "{% comment %}<b>{{ x }}</b>{% endcomment %}",
		});
		expect(tokens).toContainEqual({ type: "tag", value: "i" });
	});

	test("paints a doc block and an inline comment whole", () => {
		let tokens = scan("{%- doc -%}\n  @param {string} x\n{%- enddoc -%}\n{% # a note -%}", liquid);

		expect(tokens).toEqual([
			{ type: "comment", value: "{%- doc -%}\n  @param {string} x\n{%- enddoc -%}" },
			{ type: "plain", value: "\n" },
			{ type: "comment", value: "{% # a note -%}" },
		]);
	});

	test("leaves a raw body as text", () => {
		let code = "{%- raw -%}{{ x }} <b>{% if %}</b>{%- endraw -%}<i>";
		let tokens = scan(code, liquid);

		expect(tokens.map((token) => token.value).join("")).toBe(code);

		expect(tokens).toEqual([
			{ type: "punctuation", value: "{%-" },
			{ type: "plain", value: " " },
			{ type: "keyword", value: "raw" },
			{ type: "plain", value: " " },
			{ type: "punctuation", value: "-%}" },
			{ type: "plain", value: "{{ x }} <b>{% if %}</b>" },
			{ type: "punctuation", value: "{%-" },
			{ type: "plain", value: " " },
			{ type: "keyword", value: "endraw" },
			{ type: "plain", value: " " },
			{ type: "punctuation", value: "-%}<" },
			{ type: "tag", value: "i" },
			{ type: "punctuation", value: ">" },
		]);
	});

	test("paints every line of a liquid tag as a tag statement", () => {
		let code =
			"{%- liquid\n  # pick a size\n  assign size = 2 | plus: 1\n  if size > 2\n    echo 'big'\n  endif\n  comment\n    skipped\n  endcomment\n-%}\n";
		let tokens = scan(code, liquid);

		expect(tokens.map((token) => token.value).join("")).toBe(code);

		expect(tokens.filter((token) => token.type === "keyword").map((token) => token.value)).toEqual([
			"liquid",
			"assign",
			"if",
			"echo",
			"endif",
		]);
		expect(tokens.filter((token) => token.type === "comment").map((token) => token.value)).toEqual([
			"# pick a size",
			"comment\n    skipped\n  endcomment",
		]);
		expect(tokens).toContainEqual({ type: "function", value: "plus" });
		expect(tokens).toContainEqual({ type: "string", value: "'big'" });
		expect(tokens.at(-2)).toEqual({ type: "punctuation", value: "-%}" });
	});

	test("paints Liquid inside a quoted attribute value", () => {
		let tokens = scan(
			"<a href=\"{{ page.url }}\" class='nav {% if active %}on{% endif %}'>",
			liquid,
		);

		expect(tokens).toEqual([
			{ type: "punctuation", value: "<" },
			{ type: "tag", value: "a" },
			{ type: "plain", value: " " },
			{ type: "attr-name", value: "href" },
			{ type: "operator", value: "=" },
			{ type: "attr-value", value: '"' },
			{ type: "punctuation", value: "{{" },
			{ type: "plain", value: " " },
			{ type: "variable", value: "page" },
			{ type: "punctuation", value: "." },
			{ type: "property", value: "url" },
			{ type: "plain", value: " " },
			{ type: "punctuation", value: "}}" },
			{ type: "attr-value", value: '"' },
			{ type: "plain", value: " " },
			{ type: "attr-name", value: "class" },
			{ type: "operator", value: "=" },
			{ type: "attr-value", value: "'nav " },
			{ type: "punctuation", value: "{%" },
			{ type: "plain", value: " " },
			{ type: "keyword", value: "if" },
			{ type: "plain", value: " " },
			{ type: "variable", value: "active" },
			{ type: "plain", value: " " },
			{ type: "punctuation", value: "%}" },
			{ type: "attr-value", value: "on" },
			{ type: "punctuation", value: "{%" },
			{ type: "plain", value: " " },
			{ type: "keyword", value: "endif" },
			{ type: "plain", value: " " },
			{ type: "punctuation", value: "%}" },
			{ type: "attr-value", value: "'" },
			{ type: "punctuation", value: ">" },
		]);
	});

	test("paints Liquid in a bare attribute value and between attributes", () => {
		let tokens = scan("<input value={{ q }} {% if on %}checked{% endif %}>", liquid);

		expect(tokens).toContainEqual({ type: "variable", value: "q" });
		expect(tokens).toContainEqual({ type: "keyword", value: "if" });
		expect(tokens).toContainEqual({ type: "attr-name", value: "checked" });
		expect(tokens.at(-1)).toEqual({ type: "punctuation", value: "%}>" });
	});

	test("paints Liquid inside a style body, and returns to CSS after it", () => {
		let code = "<style>\n  .a { color: {{ settings.color }}; margin: 0; }\n</style>\n";
		let tokens = scan(code, liquid);

		expect(tokens.map((token) => token.value).join("")).toBe(code);

		expect(tokens).toContainEqual({ type: "tag", value: ".a" });
		expect(tokens).toContainEqual({ type: "variable", value: "settings" });
		expect(tokens).toContainEqual({ type: "property", value: "margin" });
		expect(tokens).toContainEqual({ type: "number", value: "0" });
	});

	test("leaves a lone brace in markup to HTML", () => {
		let tokens = scan("<p data-x={a}>{ not liquid }</p>", liquid);

		expect(tokens).toContainEqual({ type: "attr-value", value: "{a}" });
		expect(tokens).toContainEqual({ type: "plain", value: "{ not liquid }" });
	});
});
