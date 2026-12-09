/**
 * The Liquid grammar: `{{ }}` output and `{% %}` tags over the markup grammar,
 * so a template's HTML, its stylesheet and its script paint as they do in a
 * plain document while every delimiter Liquid reads first paints as Liquid.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grammar, Rule } from "../lexer.js";

import { compose } from "../lexer.js";

import { html } from "./html.js";

/**
 * A name in an expression. A `-` belongs to it unless it is the trim marker of
 * the delimiter that follows, so `{{ x-}}` keeps its marker.
 */
const NAME = String.raw`[A-Za-z_](?:\w|-(?![%}]\}))*\??`;

/** A tag's closing delimiter, with or without its trim marker. */
const TAG_CLOSE = String.raw`-?%\}`;

/**
 * The values, names and operators Liquid reads inside `{{ }}` and `{% %}`.
 * Strings end at the line or at the delimiter, so one left open still hands
 * the closing `}}` back to the rule that ends the expression.
 */
const EXPRESSION: Rule[] = [
	{ type: "string", match: /"(?:[^"\n}%-]|[}%](?!\})|-(?![%}]\}))*"?/y },
	{ type: "string", match: /'(?:[^'\n}%-]|[}%](?!\})|-(?![%}]\}))*'?/y },
	{ type: "function", match: new RegExp(String.raw`(?<=\|\s*)${NAME}`, "y") },
	{ type: "property", match: new RegExp(String.raw`(?<=\.)${NAME}`, "y") },
	/** A named argument: `limit: 2`, `cols: 3`, a filter's `allow_false: true`. */
	{ type: "property", match: new RegExp(String.raw`(?<![\w.-])${NAME}(?=\s*:)`, "y") },
	{ type: "boolean", match: /(?<![\w.-])(?:true|false)\b(?![-?])/y },
	{ type: "constant", match: /(?<![\w.-])(?:nil|null|empty|blank)\b(?![-?])/y },
	{ type: "operator", match: /(?<![\w.-])(?:contains|and|or|in)\b(?![-?])/y },
	{ type: "keyword", match: /(?<![\w.-])(?:with|as|for|reversed)\b(?![-?])/y },
	{ type: "number", match: /-?\d+(?:\.\d+)?/y },
	{ type: "variable", match: new RegExp(NAME, "y") },
	{ type: "operator", match: /==|!=|<>|<=|>=|[<>=|]/y },
	{ type: "punctuation", match: /\.\.|[[\](),.:]/y },
];

/**
 * Where Liquid starts, tried in every mode of the markup grammar: Liquid runs
 * before the browser reads the HTML, so a delimiter is Liquid's wherever it
 * appears. The bodies of `comment`, `doc` and an inline `#` are whole comments.
 */
const OPENERS: Rule[] = [
	{
		type: "comment",
		match:
			/\{%-?\s*comment\s*-?%\}(?:(?!\{%-?\s*endcomment\s*-?%\})[\s\S])*(?:\{%-?\s*endcomment\s*-?%\})?/y,
	},
	{
		type: "comment",
		match: /\{%-?\s*doc\s*-?%\}(?:(?!\{%-?\s*enddoc\s*-?%\})[\s\S])*(?:\{%-?\s*enddoc\s*-?%\})?/y,
	},
	{ type: "comment", match: /\{%-?\s*#(?:[^%]|%(?!\}))*(?:%\})?/y },
	{ type: "punctuation", match: /\{%-?(?=\s*raw\s*-?%\})/y, push: "liquid-raw" },
	{ type: "punctuation", match: /\{%-?(?=\s*liquid\b)/y, push: "liquid-lines" },
	{ type: "punctuation", match: /\{%-?/y, push: "liquid-tag" },
	{ type: "punctuation", match: /\{\{-?/y, push: "liquid-output" },
];

/**
 * A quoted attribute value's text, up to its quote or the next Liquid
 * delimiter, so `href="{{ page.url }}"` paints the output inside the value.
 */
const VALUE_TEXT = {
	double: /(?:[^"{]|\{(?![{%]))+/y,
	single: /(?:[^'{]|\{(?![{%]))+/y,
};

/**
 * The markup tag's attribute rules, narrowed to stop at a Liquid delimiter. A
 * name never follows the `<` or `/` that opens the tag, where the tag's own
 * name is read.
 */
const ATTRIBUTES: Rule[] = [
	{ type: "attr-value", match: /"/y, push: "liquid-attr-double" },
	{ type: "attr-value", match: /'/y, push: "liquid-attr-single" },
	{ type: "attr-value", match: /(?<==\s*)(?:[^\s"'=<>`{]|\{(?![{%]))+/y },
	{ type: "attr-name", match: /(?<![</])(?:[^\s"'=<>/{]|\{(?![{%]))+/y },
];

/**
 * The openers placed ahead of every mode the markup grammar has, including the
 * modes of the stylesheet and script it embeds.
 */
const EVERYWHERE: Record<string, Rule[]> = Object.fromEntries(
	Object.keys(html).map((mode) => [mode, OPENERS]),
);

/**
 * The modes inside Liquid's delimiters, and the two quoted attribute values
 * that can hold them.
 */
const LIQUID: Record<string, Rule[]> = {
	tag: ATTRIBUTES,

	"liquid-output": [{ type: "punctuation", match: /-?\}\}/y, pop: true }, ...EXPRESSION],

	/** A tag, whose first word is its name. */
	"liquid-tag": [
		{ type: "punctuation", match: new RegExp(TAG_CLOSE, "y"), pop: true },
		{ type: "keyword", match: new RegExp(String.raw`(?<=\{%-?\s*)${NAME}`, "y") },
		...EXPRESSION,
	],

	/**
	 * A `{% liquid %}` tag, where every line is a tag statement without its
	 * delimiters, a `#` line is a comment, and the lines from `comment` to
	 * `endcomment` are one.
	 */
	"liquid-lines": [
		{ type: "punctuation", match: new RegExp(TAG_CLOSE, "y"), pop: true },
		{
			type: "comment",
			match: /(?<=(?:\n|\{%-?)[^\S\n]*)#(?:[^\n%-]|%(?!\})|-(?!%\}))*/y,
		},
		{
			type: "comment",
			match: /(?<=\n[^\S\n]*)comment\b(?:(?!\bendcomment\b|-?%\})[\s\S])*(?:endcomment\b)?/y,
		},
		{ type: "keyword", match: new RegExp(String.raw`(?<=(?:\n|\{%-?)[^\S\n]*)${NAME}`, "y") },
		...EXPRESSION,
	],

	/**
	 * A `raw` block from its tag's name to its `endraw`, where the body is text
	 * as written: nothing in it but the closing tag is painted.
	 */
	"liquid-raw": [
		{ type: "keyword", match: /(?<=\{%-?\s*)(?:end)?raw\b/y },
		{ type: "punctuation", match: /(?<=\{%-?\s*endraw\s*)-?%\}/y, pop: true },
		{ type: "punctuation", match: /(?<=\{%-?\s*raw\s*)-?%\}/y },
		{ type: "punctuation", match: /\{%-?(?=\s*endraw\s*-?%\})/y },
	],

	"liquid-attr-double": [
		...OPENERS,
		{ type: "attr-value", match: /"/y, pop: true },
		{ type: "attr-value", match: VALUE_TEXT.double },
	],

	"liquid-attr-single": [
		...OPENERS,
		{ type: "attr-value", match: /'/y, pop: true },
		{ type: "attr-value", match: VALUE_TEXT.single },
	],
};

/**
 * Highlights Liquid templates: HTML everywhere outside the delimiters, and
 * tags, filters, operators and values inside them, in text, in attribute
 * values, and in the stylesheet and script a template embeds.
 *
 * @example scan('<a href="{{ page.url }}">{{ page.title | upcase }}</a>', liquid)
 */
export const liquid: Grammar = compose(EVERYWHERE, LIQUID, html);
