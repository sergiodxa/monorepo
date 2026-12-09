/**
 * The templates the differential conformance test renders through this package and
 * through LiquidJS, by feature, with the partials both engines see. Kept apart from the
 * test so other suites, like the stringify round trip, run the same templates.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
/** One template, its variables, and, when LiquidJS differs from Ruby, Ruby's output. */
export interface DifferentialCase {
	source: string;
	variables?: Record<string, unknown>;
	ruby?: string;
}

/** The partials both engines see. */
export const PARTIALS = { card: "<i>{{ item }}{{ x }}</i>", row: "[{{ row }}]" };

/** Templates by feature. */
export const CASES: Record<string, DifferentialCase[]> = {
	output: [
		{ source: "plain text" },
		{ source: "{{ name }}", variables: { name: "Ada" } },
		{
			source: "{{ user.name }} {{ user['name'] }} {{ users[0].name }}",
			variables: { user: { name: "A" }, users: [{ name: "B" }] },
		},
		{ source: "{{ missing }}|{{ missing.deep }}|{{ nil }}" },
		{ source: "{{ 1 }} {{ 1.5 }} {{ -3 }} {{ true }} {{ false }} {{ 'str' }} {{ \"dq\" }}" },
		{
			source: "{{ list }} {{ list.size }} {{ list.first }} {{ list.last }} {{ list[-1] }}",
			variables: { list: [1, 2, 3] },
		},
		{ source: "{{ s.size }}", variables: { s: "hello" } },
		{ source: "{{ hash.size }} {{ hash.a }}", variables: { hash: { a: 1, b: 2 } } },
		{ source: "{{ a[key] }}", variables: { a: { x: "found" }, key: "x" } },
		{ source: "{{ (1..4) }}", ruby: "1..4" },
	],
	whitespace: [
		{ source: "a  {{- 'b' -}}  c" },
		{ source: "a\n{%- if true -%}\n b \n{%- endif -%}\nc" },
		{ source: "  {%- assign x = 1 %}  x" },
		{ source: "{% raw -%}  {{ x }}  {%- endraw %}" },
	],
	conditions: [
		{ source: "{% if a %}A{% elsif b %}B{% else %}C{% endif %}", variables: { a: false, b: true } },
		{ source: "{% if 0 %}zero{% endif %}{% if '' %}empty{% endif %}{% if nil %}nil{% endif %}" },
		{ source: "{% unless a %}not a{% else %}a{% endunless %}", variables: { a: false } },
		{ source: "{% if a == 1 and b != 2 or c %}yes{% endif %}", variables: { a: 1, b: 2, c: true } },
		{ source: "{% if true or false and false %}T{% endif %}" },
		{ source: "{% if false and false or true %}T{% else %}F{% endif %}" },
		{
			source: "{% if 'abc' contains 'b' %}s{% endif %}{% if list contains 2 %}a{% endif %}",
			variables: { list: [1, 2] },
		},
		{
			source:
				"{% if 2 > 1 %}gt{% endif %}{% if 'b' >= 'a' %}ge{% endif %}{% if 1 <> 2 %}ne{% endif %}",
			ruby: "gtgene",
		},
		{
			source:
				"{% if e == empty %}e{% endif %}{% if s == blank %}b{% endif %}{% if l != empty %}l{% endif %}",
			variables: { e: [], s: " ", l: [1] },
		},
		{
			source: "{% case x %}{% when 'a' %}A{% when 'b' or 'c' %}BC{% else %}else{% endcase %}",
			variables: { x: "c" },
		},
		{ source: "{% case x %}{% when 1 %}one{% endcase %}", variables: { x: 2 } },
	],
	loops: [
		{
			source:
				"{% for x in list %}{{ forloop.index }}:{{ x }}{% unless forloop.last %},{% endunless %}{% endfor %}",
			variables: { list: ["a", "b", "c"] },
		},
		{
			source:
				"{% for x in list %}{{ forloop.index0 }}{{ forloop.rindex }}{{ forloop.rindex0 }}{{ forloop.first }}{{ forloop.length }}{% endfor %}",
			variables: { list: [1, 2] },
		},
		{
			source:
				"{% for i in (1..10) %}{% if i == 3 %}{% continue %}{% endif %}{% if i == 6 %}{% break %}{% endif %}{{ i }}{% endfor %}",
		},
		{ source: "{% for i in (3..1) %}{{ i }}{% else %}none{% endfor %}" },
		{
			source:
				"{% for x in list limit: 2 %}{{ x }}{% endfor %}|{% for x in list offset: continue %}{{ x }}{% endfor %}",
			variables: { list: [1, 2, 3, 4] },
		},
		{ source: "{% for x in list reversed %}{{ x }}{% endfor %}", variables: { list: [1, 2, 3] } },
		{
			source: "{% for pair in hash %}{{ pair[0] }}={{ pair[1] }};{% endfor %}",
			variables: { hash: { a: 1, b: 2 } },
		},
		{
			source:
				"{% for o in (1..2) %}{% for i in (1..2) %}{{ forloop.parentloop.index }}{{ forloop.index }} {% endfor %}{% endfor %}",
		},
		{ source: "{% for i in (a..b) %}{{ i }}{% endfor %}", variables: { a: 2, b: "4" } },
		{ source: "{% for x in nothing %}x{% else %}empty{% endfor %}" },
		{
			source: "{% tablerow i in (1..3) cols: 2 %}{{ i }}{% endtablerow %}",
			ruby: '<tr class="row1">\n<td class="col1">1</td><td class="col2">2</td></tr>\n<tr class="row2"><td class="col1">3</td></tr>\n',
		},
		{
			source:
				"{% cycle 'a', 'b', 'c' %}{% cycle 'a', 'b', 'c' %}{% cycle 'x': 1, 2 %}{% cycle 'x': 1, 2 %}{% cycle 'x': 1, 2 %}",
		},
	],
	variables: [
		{ source: "{% assign x = 'hi' | upcase %}{{ x }}" },
		{ source: "{% capture c %}a{{ 1 | plus: 1 }}b{% endcapture %}{{ c }}{{ c | size }}" },
		{ source: "{% increment n %}{% increment n %}{{ n }}{% decrement m %}{% decrement m %}" },
		{ source: "{% assign n = 5 %}{% increment n %}{{ n }}" },
		{
			source:
				"{% liquid\nassign items = 'a,b' | split: ','\nfor i in items\n  echo i | upcase\nendfor\n%}",
		},
		{ source: "{% # a comment %}x{% comment %}{% if %}{% endcomment %}y" },
	],
	partials: [
		{ source: "{% render 'card', item: 1 %}", variables: { x: "hidden" } },
		{ source: "{% render 'card' with 5 as item %}" },
		{ source: "{% render 'card' for list as item %}", variables: { list: [1, 2] } },
		{ source: "{% include 'card' %}", variables: { item: 3, x: "seen" } },
		{ source: "{% include 'row' with 'r' %}" },
		{ source: "{% assign name = 'row' %}{% include name, row: 9 %}" },
	],
	strings: [
		{ source: "{{ 'abc' | append: 'd' | prepend: '_' }}" },
		{ source: "{{ 'hELLO wORLD' | capitalize }} {{ 'ABC' | downcase }} {{ 'abc' | upcase }}" },
		{ source: "[{{ '  a  ' | strip }}][{{ '  a  ' | lstrip }}][{{ '  a  ' | rstrip }}]" },
		{ source: "{{ '<p>x<b>y</b></p>' | strip_html }}" },
		{ source: "{{ 'a\nb' | strip_newlines }}|{{ 'a\nb' | newline_to_br }}" },
		{
			source:
				"{{ 'aXbXc' | replace: 'X', '-' }} {{ 'aXbXc' | replace_first: 'X', '-' }} {{ 'aXbXc' | replace_last: 'X', '-' }}",
		},
		{
			source:
				"{{ 'aXbXc' | remove: 'X' }} {{ 'aXbXc' | remove_first: 'X' }} {{ 'aXbXc' | remove_last: 'X' }}",
		},
		{
			source:
				"{{ 'a,b,,' | split: ',' | size }} {{ 'a b  c' | split: ' ' | join: '|' }} {{ 'abc' | split: '' | join: '.' }}",
		},
		{ source: "{{ 'hello' | slice: 1 }} {{ 'hello' | slice: 1, 3 }} {{ 'hello' | slice: -3, 2 }}" },
		{
			source:
				"{{ 'The quick brown fox' | truncate: 10 }}|{{ 'abc' | truncate: 10 }}|{{ 'abcdef' | truncate: 4, '' }}",
		},
		{
			source:
				"{{ 'one two three four' | truncatewords: 2 }}|{{ 'one two' | truncatewords: 5 }}|{{ 'a b c' | truncatewords: 2, '--' }}",
		},
		{
			source: "{{ '<a href=\"x\">&</a>' | escape }} {{ '&amp; <' | escape_once }}",
			ruby: "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt; &amp; &lt;",
		},
		{ source: "{{ 'a b&c' | url_encode }} {{ 'a+b%26c' | url_decode }}" },
		{ source: "{{ 'hi there' | base64_encode }} {{ 'aGkgdGhlcmU=' | base64_decode }}" },
		{ source: "{{ 'hello' | size }} {{ nil | size }}" },
	],
	math: [
		{
			source:
				"{{ 4 | plus: 2 }} {{ 4 | minus: 6 }} {{ 3 | times: 1.5 }} {{ 10 | divided_by: 4 }} {{ 7 | modulo: 3 }}",
			ruby: "6 -2 4.5 2 1",
		},
		{
			source:
				"{{ -3 | abs }} {{ 1.2 | ceil }} {{ 1.8 | floor }} {{ 1.25 | round: 1 }} {{ 2.5 | round }}",
		},
		{ source: "{{ 5 | at_least: 7 }} {{ 5 | at_most: 3 }} {{ '3' | plus: '4' }}" },
	],
	arrays: [
		{
			source:
				"{{ list | join: ', ' }} {{ list | first }} {{ list | last }} {{ list | reverse | join }}",
			variables: { list: [3, 1, 2] },
		},
		{
			source:
				"{{ list | sort | join }} {{ words | sort | join }} {{ words | sort_natural | join }}",
			variables: { list: [3, 1, 2], words: ["b", "C", "a"] },
		},
		{
			source: "{{ list | uniq | join }} {{ list | compact | size }}",
			variables: { list: [1, 1, null, 2] },
		},
		{
			source:
				"{{ items | map: 'n' | join }} {{ items | where: 'ok', true | size }} {{ items | sum: 'n' }}",
			variables: {
				items: [
					{ n: 1, ok: true },
					{ n: 2, ok: false },
				],
			},
		},
		{ source: "{{ a | concat: b | join }}", variables: { a: [1], b: [2, 3] } },
		{
			source: "{{ items | sort: 'n' | map: 'n' | join }}",
			variables: { items: [{ n: 2 }, { n: 1 }] },
		},
		{
			source:
				"{{ list | default: 'none' }} {{ '' | default: 'empty' }} {{ false | default: 'f', allow_false: true }}",
			variables: { list: [] },
		},
	],
	dates: [
		{ source: "{{ '2026-12-08T10:05:03' | date: '%Y-%m-%d %H:%M:%S %a %b %j' }}" },
		{ source: "{{ 0 | date: '%Y' }} {{ 'not a date' | date: '%Y' }}" },
	],
};
