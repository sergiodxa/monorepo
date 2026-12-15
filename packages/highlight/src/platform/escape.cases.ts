/**
 * What `highlight` writes for a token's text under every `#platform/escape` variant, written
 * once and run on each runtime: the threads pool, workerd, Chromium and a Bun child process.
 * Quotes stay as written, and text that already looks like an entity is escaped again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** One text and what escaping it must write. */
export interface EscapeCase {
	name: string;
	text: string;
	expected: string;
}

/** Every case, in a fixed order. */
export const ESCAPE_CASES: EscapeCase[] = [
	{ name: "an empty text", text: "", expected: "" },
	{ name: "a text with nothing to replace", text: "plain words 123", expected: "plain words 123" },
	{ name: "an ampersand", text: "&", expected: "&amp;" },
	{ name: "a less-than sign", text: "<", expected: "&lt;" },
	{ name: "a greater-than sign", text: ">", expected: "&gt;" },
	{ name: "quotes alone, kept", text: `"'`, expected: `"'` },
	{
		name: "every character in a row, at both ends, quotes kept",
		text: `&<>"'mid'"><&`,
		expected: `&amp;&lt;&gt;"'mid'"&gt;&lt;&amp;`,
	},
	{
		name: "a string token holding a tag and a script",
		text: `"<img src=x onerror='alert(1)'>&<script>"`,
		expected: `"&lt;img src=x onerror='alert(1)'&gt;&amp;&lt;script&gt;"`,
	},
	{
		name: "entities already written, escaped again",
		text: "&amp; &#39; &#x27; &quot; &lt;",
		expected: "&amp;amp; &amp;#39; &amp;#x27; &amp;quot; &amp;lt;",
	},
	{
		name: "a backtick, an equals sign and an at sign, kept",
		text: "`a`=@<b>",
		expected: "`a`=@&lt;b&gt;",
	},
	{
		name: "non-ASCII text around replaced characters",
		text: "café <b>naïve</b> 😀 & “quotes” 'ok'",
		expected: "café &lt;b&gt;naïve&lt;/b&gt; 😀 &amp; “quotes” 'ok'",
	},
	{
		name: "a long text with replacements spread through it",
		text: "a && b ".repeat(500) + "<end>",
		expected: "a &amp;&amp; b ".repeat(500) + "&lt;end&gt;",
	},
	{
		name: "a lone surrogate beside a replaced character",
		text: "\uD800<\uDC00",
		expected: "\uD800&lt;\uDC00",
	},
];

/** What a variant wrote for each case, in case order. */
export function observe(escapeMarkup: (text: string) => string): string[] {
	return ESCAPE_CASES.map((entry) => escapeMarkup(entry.text));
}
