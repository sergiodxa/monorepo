/**
 * What `escape` answers under every `#platform/escape` variant, written once and run on each
 * runtime: the threads pool, workerd, Chromium and a Bun child process. The cases hold each
 * replaced character alone, beside the others, at both ends, inside non-ASCII text and inside
 * entity-looking text, which `escape` escapes again.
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
	{ name: "each character alone", text: "&", expected: "&amp;" },
	{ name: "a less-than sign", text: "<", expected: "&lt;" },
	{ name: "a greater-than sign", text: ">", expected: "&gt;" },
	{ name: "a double quote", text: '"', expected: "&quot;" },
	{ name: "an apostrophe", text: "'", expected: "&#39;" },
	{
		name: "every character in a row, at both ends",
		text: `&<>"'mid'"><&`,
		expected: "&amp;&lt;&gt;&quot;&#39;mid&#39;&quot;&gt;&lt;&amp;",
	},
	{
		name: "a tag with attributes and a script",
		text: `<a href="x?a=1&b=2" title='t'>O'Brien</a><script>alert("x")</script>`,
		expected:
			"&lt;a href=&quot;x?a=1&amp;b=2&quot; title=&#39;t&#39;&gt;O&#39;Brien&lt;/a&gt;&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;",
	},
	{
		name: "entities already written, escaped again",
		text: "&amp; &#39; &#x27; &quot;",
		expected: "&amp;amp; &amp;#39; &amp;#x27; &amp;quot;",
	},
	{
		name: "non-ASCII text around replaced characters",
		text: "café <b>naïve</b> 😀 & “quotes” 'ok'",
		expected: "café &lt;b&gt;naïve&lt;/b&gt; 😀 &amp; “quotes” &#39;ok&#39;",
	},
	{
		name: "a long text with replacements spread through it",
		text: "word & ".repeat(500) + "<end>",
		expected: "word &amp; ".repeat(500) + "&lt;end&gt;",
	},
	{
		name: "a lone surrogate beside a replaced character",
		text: "\uD800<\uDC00",
		expected: "\uD800&lt;\uDC00",
	},
];

/** What a variant wrote for each case, in case order. */
export function observe(escapeHTML: (text: string) => string): string[] {
	return ESCAPE_CASES.map((entry) => escapeHTML(entry.text));
}
