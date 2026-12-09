/**
 * `Liquid.stringify` writes a tree back as Liquid that parses to the same tree and renders
 * the same output: checked over every liquid-spec and differential case, and for the
 * layout, trim markers and comments an author wrote.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFileSync } from "node:fs";

import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { CASES as DIFFERENTIAL_CASES, PARTIALS } from "./conformance/liquidjs-cases.js";
import { toHTML } from "./html/index.js";

import { Liquid, LiquidStringifyError } from "./index.js";

/** One liquid-spec case, as far as a round trip reads it. */
interface SpecCase {
	name: string;
	template: string;
	environment?: Record<string, unknown>;
	filesystem?: Record<string, string>;
}

/** Every vendored liquid-spec case. */
const SPEC_CASES = JSON.parse(
	readFileSync(new URL("./conformance/liquid-spec/cases.json", import.meta.url), "utf8"),
) as SpecCase[];

/** The moment every render reads as now, so two renders of one case agree. */
const NOW = new Date("2024-01-01T00:01:58Z");

/** Parses, failing the test on a syntax error. */
function parse(source: string): Liquid.Template {
	return unwrap(Liquid.parse(source));
}

/** Writes a template back, failing the test when it cannot. */
function stringify(source: string): string {
	return unwrap(Liquid.stringify(parse(source)));
}

/** A copy of a tree without positions, which a written-back template moves. */
function withoutPositions(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(withoutPositions);
	if (typeof value !== "object" || value === null) return value;
	let copy: Record<string, unknown> = {};
	for (let [key, entry] of Object.entries(value)) {
		if (key !== "position") copy[key] = withoutPositions(entry);
	}
	return copy;
}

/** What a template renders, or the message of the error that stopped it. */
function render(template: Liquid.Template, options: Liquid.EvaluateOptions): string {
	let result = Liquid.evaluate(template, { now: NOW, ...options });
	return isFailure(result) ? `error: ${result.error.message}` : toHTML(result.data);
}

/** Parsed partials by name, leaving out any that fail to parse. */
function partials(files: Record<string, string> = {}): Record<string, Liquid.Template> {
	let found: Record<string, Liquid.Template> = {};
	for (let [name, source] of Object.entries(files)) {
		let parsed = Liquid.parse(String(source));
		if (isSuccess(parsed)) found[name.toLowerCase().replace(/\.liquid$/, "")] = parsed.data;
	}
	return new Proxy(found, {
		get: (target, name) =>
			typeof name === "string" ? target[name.toLowerCase().replace(/\.liquid$/, "")] : undefined,
	});
}

/**
 * Checks the round trip of one source: the written template parses to the same tree,
 * renders the same output, and writes itself back unchanged.
 *
 * @returns Whether the source parsed, so a caller counts what it checked
 */
function roundTrip(source: string, options: () => Liquid.EvaluateOptions): boolean {
	let parsed = Liquid.parse(source);
	if (isFailure(parsed)) return false;
	let written = Liquid.stringify(parsed.data);
	if (isFailure(written)) throw written.error;
	let reparsed = unwrap(Liquid.parse(written.data));
	expect(withoutPositions(reparsed)).toEqual(withoutPositions(parsed.data));
	expect(render(reparsed, options())).toBe(render(parsed.data, options()));
	expect(unwrap(Liquid.stringify(reparsed))).toBe(written.data);
	return true;
}

describe("round trip", () => {
	test("every liquid-spec case parses back to its tree and renders the same", () => {
		let checked = 0;
		for (let spec of SPEC_CASES) {
			let options = () => ({
				globals: structuredClone(spec.environment ?? {}),
				partials: partials(spec.filesystem),
			});
			try {
				if (roundTrip(spec.template, options)) checked++;
			} catch (error) {
				throw new Error(`${spec.name}: ${JSON.stringify(spec.template)}`, { cause: error });
			}
		}
		expect(checked).toBeGreaterThan(2000);
	});

	test.each(Object.values(DIFFERENTIAL_CASES).flat())("$source", ({ source, variables = {} }) => {
		let options = () => ({ variables: structuredClone(variables), partials: partials(PARTIALS) });
		expect(roundTrip(source, options)).toBe(true);
	});
});

describe("Liquid.stringify", () => {
	test("normalizes spacing inside tags and outputs", () => {
		expect(stringify("{{user.name|upcase}}")).toBe("{{ user.name | upcase }}");
		expect(stringify("{%if a and b%}x{%endif%}")).toBe("{% if a and b %}x{% endif %}");
		expect(stringify("{{ x | default:'x' , size:2 }}")).toBe('{{ x | default: "x", size: 2 }}');
		expect(stringify("{{ a['b c'][0]['size'].size }}")).toBe('{{ a["b c"][0]["size"].size }}');
	});

	test("writes a source in normalized style back unchanged, layout and trim markers included", () => {
		let source = [
			"<ul>",
			"  {%- for item in items reversed limit: 2 offset: 1 -%}",
			"    <li>{{- item.name | escape -}}</li>",
			"  {%- else -%}",
			"    <li>none</li>",
			"  {%- endfor %}",
			"</ul>",
			"{% unless user %}guest{% elsif user.admin %}admin{% else %}user{% endunless %}",
			"{% case x %}",
			"  {% when 1, 2 %}low",
			"  {% else %}high",
			"{% endcase %}",
			"{% assign total = price | times: 2 | plus: 1 %}{% capture title %}<b>{{ page.title }}</b>{% endcapture %}",
			'{% cycle "odd", "even" %}{% cycle "g": "a", "b" %}',
			"{% tablerow p in products cols: 2 limit: 4 %}{{ p }}{% endtablerow %}",
			'{% render "card" with product as item, size: "large" %}{% render "row" for rows as row %}',
			"{% include section.type, title: 'it\"s' %}",
			"{% increment n %}{% decrement n %}",
			"{% for i in (1..5) %}{% if i == 2 %}{% continue %}{% elsif i > 3 or i contains 4 %}{% break %}{% endif %}{% endfor %}",
			"{% if a != empty and b == blank %}{{ nil }}{{ true }}{{ -1.5 }}{% endif %}",
			"{% badge tone: 'warn' %}hi{% endbadge %}{% section 'header' %}",
		].join("\n");
		expect(stringify(source)).toBe(source);
	});

	test("keeps the author's whitespace and only the trim markers they wrote", () => {
		let source = "a  {%- if true %}\n\t b \n{% endif -%}  c";
		let written = stringify(source);
		expect(written).toBe(source);
		expect(render(parse(written), {})).toBe("a\n\t b \nc");
	});

	test("keeps comments, raw bodies and liquid tags", () => {
		let source = [
			"{%- comment -%} a {% if %} note {% endcomment %}",
			"{% doc %}\n  @param {string} title\n{% enddoc %}",
			"{% # inline note %}{%- # -%}",
			"{% raw -%} {{ kept }} {%- endraw %}",
			"{% liquid",
			"  # set up",
			"  assign x = 1",
			"  if x == 1",
			"    echo x | plus: 1",
			"  endif",
			"  comment",
			"    hidden",
			"  endcomment",
			"%}",
		].join("\n");
		let template = parse(source);
		expect(template.children.filter((node) => node.type === "comment")).toHaveLength(4);
		expect(stringify(source)).toBe(source);
		expect(render(template, {})).toBe("\n\n {{ kept }} \n2");
	});

	test("writes an echo as output and a one-line liquid tag as lines", () => {
		expect(stringify("{% echo 'x' | upcase %}")).toBe('{{ "x" | upcase }}');
		expect(stringify("{%- liquid assign a = 1 -%}")).toBe("{%- liquid\n  assign a = 1\n-%}");
		expect(stringify("{% liquid %}{{}}")).toBe('{% liquid %}{{ "" }}');
	});

	test("prefers double quotes, falling back to single quotes", () => {
		expect(stringify(`{{ 'say "hi"' }}{{ "it's" }}`)).toBe(`{{ 'say "hi"' }}{{ "it's" }}`);
	});

	test("fails on a string holding both quote kinds", () => {
		let template: Liquid.Template = {
			type: "template",
			children: [
				{
					type: "output",
					value: { expression: { type: "literal", value: `it's "x"` }, filters: [] },
					position: parse("{{ x }}").children[0]!.position,
				},
			],
		};
		let result = Liquid.stringify(template);
		expect(isFailure(result)).toBe(true);
		if (isSuccess(result)) return;
		expect(result.error).toBeInstanceOf(LiquidStringifyError);
		expect(result.error.code).toBe("unwritable-string");
		expect(result.error.details).toEqual({ value: `it's "x"` });
		expect(result.error.position?.start.offset).toBe(0);
	});

	test("fails on a negation outside unless and on text holding a delimiter", () => {
		let negated = Liquid.walk(parse("{% if a %}{% elsif b %}{% endif %}"), {
			if: (node) => ({
				...node,
				branches: node.branches.map((branch) => ({
					...branch,
					condition: { type: "not" as const, condition: branch.condition },
				})),
			}),
		});
		let written = Liquid.stringify(unwrap(negated));
		expect(isFailure(written) && written.error.code).toBe("unwritable-condition");

		let text = Liquid.walk(parse("x"), { text: (node) => ({ ...node, value: "{{ y }}" }) });
		let failed = Liquid.stringify(unwrap(text));
		expect(isFailure(failed) && failed.error.code).toBe("unwritable-text");
	});

	test("keeps a loop's collection as written, since its name keys offset: continue", () => {
		let source =
			"{% for x in (1 .. 3) limit: 1 %}{{ x }}{% endfor %}{% for x in (1 .. 3) offset: continue %}{{ x }}{% endfor %}";
		let written = stringify(source);
		expect(written).toContain("for x in (1 .. 3)");
		expect(render(parse(written), {})).toBe("123");
	});
});

describe("whitespace control in the tree", () => {
	test("records trim markers on nodes and keeps text whitespace", () => {
		let template = parse("a {{- x -}} b {%- if y %} c {% endif -%}");
		expect(withoutPositions(template.children)).toEqual([
			{ type: "text", value: "a " },
			{
				type: "output",
				value: { expression: { type: "variable", path: ["x"] }, filters: [] },
				trim: { left: true, right: true },
			},
			{ type: "text", value: " b " },
			{
				type: "if",
				branches: [
					{
						condition: { type: "variable", path: ["y"] },
						children: [{ type: "text", value: " c " }],
					},
				],
				trim: { left: true },
				endTrim: { right: true },
			},
		]);
		expect(render(template, { variables: { x: 1, y: true } })).toBe("a1b c ");
	});

	test("trims across an inline comment and around raw", () => {
		expect(render(parse("a {%- # note -%} b"), {})).toBe("ab");
		expect(render(parse("a {%- raw -%} {{ x }} {%- endraw -%} b"), {})).toBe("a {{ x }} b");
	});

	test("trims text inside a block from its elsif, else and end tags", () => {
		let source = "{% if a -%} x {%- elsif b -%} y {%- else -%} z {%- endif %}";
		expect(render(parse(source), { variables: { a: true } })).toBe("x");
		expect(render(parse(source), { variables: { b: true } })).toBe("y");
		expect(render(parse(source), {})).toBe("z");
		let cases = "{% case v -%}\n {%- when 1 -%} one {%- else -%} other {%- endcase %}";
		expect(render(parse(cases), { variables: { v: 1 } })).toBe("one");
		expect(render(parse(cases), { variables: { v: 2 } })).toBe("other");
	});

	test("keeps text positions on the text as written", () => {
		let template = parse("ab  {%- if x %}{% endif %}");
		expect(template.children[0]).toMatchObject({
			value: "ab  ",
			position: { start: { offset: 0 }, end: { offset: 4 } },
		});
	});

	test("drops the whitespace of a body holding only comments and assigns", () => {
		let source =
			"{% if true %}\n  {% comment %}x{% endcomment %}\n  {% assign a = 1 %}\n{% endif %}{{ a }}";
		expect(render(parse(source), {})).toBe("1");
	});

	test("keeps an empty output, with its trim markers, as a node that counts as content", () => {
		expect(render(parse("a {{- -}} b"), {})).toBe("ab");
		expect(render(parse("{% if true %} {{ }} {% endif %}"), {})).toBe("  ");
	});

	test("reads the lines of a liquid tag as their own block", () => {
		let result = Liquid.parse("{% liquid if a %}x{% endif %}");
		expect(isFailure(result) && result.error.code).toBe("unclosed-tag");
	});
});
