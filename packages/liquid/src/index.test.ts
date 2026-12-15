/**
 * The behavior this package adds on top of Liquid: segments labeled by origin, strict
 * modes, limits, partial scoping, custom tags, walking and checking. Output parity with
 * other engines is covered by the conformance suite.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { toHTML } from "./html/index.js";
import { check } from "./plugin/check.js";

import {
	Liquid,
	LiquidLimitError,
	LiquidParseError,
	LiquidPluginError,
	LiquidRenderError,
	LiquidWalkError,
} from "./index.js";

/** Parses, failing the test on a syntax error. */
function parse(source: string): Liquid.Template {
	return unwrap(Liquid.parse(source));
}

/** Parses and evaluates, failing the test on any error. */
function segments(source: string, options: Liquid.EvaluateOptions = {}): Liquid.Segment[] {
	return unwrap(Liquid.evaluate(parse(source), options));
}

describe("Liquid.parse", () => {
	test("reports a syntax error with its line and column", () => {
		let result = Liquid.parse("line one\n  {% if %}");
		expect(isFailure(result)).toBe(true);
		if (isSuccess(result)) return;
		expect(result.error).toBeInstanceOf(LiquidParseError);
		expect(result.error.position.start).toMatchObject({ line: 2, column: 3 });
	});

	test("reports an unclosed block at its opening tag", () => {
		let result = Liquid.parse("{% for x in xs %}\nbody");
		if (isSuccess(result)) throw new Error("expected a failure");
		expect(result.error.message).toMatch(/'for' tag was never closed/);
		expect(result.error.position.start.line).toBe(1);
	});

	test("keeps the position out of the message, carrying it on position alone", () => {
		let result = Liquid.parse("{% for x in xs %}\nbody");
		if (isSuccess(result)) throw new Error("expected a failure");
		expect(result.error.message).toBe("'for' tag was never closed with 'endfor'");
	});

	test("names each parse failure with a code and the details its message interpolates", () => {
		let cases: Array<[string, string, Record<string, string>]> = [
			["{{ a", "unterminated-output", {}],
			["{% endif %}", "unexpected-tag", { tag: "endif" }],
			["{% for x %}{% endfor %}", "invalid-loop", { tag: "for" }],
			["{{ a | }}", "expected-name", { markup: "a |" }],
			["{{ a b }}", "unexpected-token", { markup: "a b", token: "b" }],
			["{{ a ; }}", "unexpected-character", { markup: "a ;", character: ";" }],
			["{% raw %}x", "unclosed-tag", { tag: "raw", end: "endraw" }],
		];
		for (let [source, code, details] of cases) {
			let result = Liquid.parse(source);
			if (isSuccess(result)) throw new Error(`expected ${source} to fail`);
			expect([source, result.error.code, result.error.details]).toEqual([source, code, details]);
		}
	});

	test("reads a tag it does not know as a block when an end tag follows", () => {
		let template = parse("{% section 'hero' %}{% form %}<input>{% endform %}");
		expect(template.children).toMatchObject([
			{ type: "tag", name: "section", markup: "'hero'" },
			{ type: "tag", name: "form", children: [{ type: "text", value: "<input>" }] },
		]);
	});

	test("produces JSON that round-trips through serialization", () => {
		let template = parse("{% for x in xs %}{{ x | plus: 1 }}{% endfor %}");
		let copy = JSON.parse(JSON.stringify(template)) as Liquid.Template;
		expect(toHTML(unwrap(Liquid.evaluate(copy, { variables: { xs: [1, 2] } })))).toBe("23");
	});
});

describe("Liquid.evaluate", () => {
	test("leaves an evaluated template equal to a fresh parse of its source", () => {
		let template = parse("Hi {{ name }}");
		Liquid.evaluate(template, { variables: { name: "Ada" } });
		expect(template).toStrictEqual(parse("Hi {{ name }}"));
		expect(JSON.parse(JSON.stringify(template))).toStrictEqual(parse("Hi {{ name }}"));
	});

	test("evaluates a frozen template, again and again", () => {
		let template = Object.freeze(parse("Hi {{ name }}"));
		for (let name of ["Ada", "Grace"]) {
			let result = unwrap(Liquid.evaluate(template, { variables: { name } }));
			expect(toHTML(result)).toBe(`Hi ${name}`);
		}
	});
});

describe("segments", () => {
	test("labels author text as markup and printed data as values", () => {
		expect(segments("<b>{{ name }}</b>", { variables: { name: "<i>" } })).toEqual([
			{ type: "markup", text: "<b>" },
			{ type: "value", text: "<i>", value: "<i>" },
			{ type: "markup", text: "</b>" },
		]);
	});

	test("keeps the printed value beside its text", () => {
		let monitor = { id: 1 };
		let [segment] = segments("{{ monitor }}", { variables: { monitor } });
		expect(segment).toMatchObject({ type: "value", value: monitor });
	});

	test("prints a bare literal string as markup, since the author wrote it", () => {
		expect(segments("{{ '<br>' }}")).toEqual([{ type: "markup", text: "<br>" }]);
	});

	test("labels escape output as markup so it is never escaped twice", () => {
		expect(segments("{{ s | escape }}", { variables: { s: "<a>" } })).toEqual([
			{ type: "markup", text: "&lt;a&gt;" },
		]);
	});

	test("labels raw output as markup", () => {
		expect(segments("{{ s | raw }}", { variables: { s: "<a>" } })).toEqual([
			{ type: "markup", text: "<a>" },
		]);
	});

	test("keeps newline_to_br's lines as values and its breaks as markup", () => {
		expect(segments("{{ s | newline_to_br }}", { variables: { s: "a\n<b>" } })).toEqual([
			{ type: "value", text: "a", value: "a" },
			{ type: "markup", text: "<br />\n" },
			{ type: "value", text: "<b>", value: "<b>" },
		]);
	});

	test("prints a captured variable as the segments it captured", () => {
		let result = segments("{% capture t %}<h1>{{ x }}</h1>{% endcapture %}{{ t }}", {
			variables: { x: "y" },
		});
		expect(result).toEqual([
			{ type: "markup", text: "<h1>" },
			{ type: "value", text: "y", value: "y" },
			{ type: "markup", text: "</h1>" },
		]);
	});

	test("turns a captured variable into a plain value once a filter changes it", () => {
		let result = segments("{% capture t %}<h1>x</h1>{% endcapture %}{{ t | upcase }}");
		expect(result).toEqual([{ type: "value", text: "<H1>X</H1>", value: "<H1>X</H1>" }]);
	});

	test("serializes with json for an attribute", () => {
		expect(toHTML(segments("{{ m | json }}", { variables: { m: { a: [1, "b"] } } }))).toBe(
			'{"a":[1,"b"]}',
		);
	});
});

describe("error modes", () => {
	test("prints nothing for an undefined variable by default", () => {
		expect(toHTML(segments("[{{ nope.deep }}]"))).toBe("[]");
	});

	test("fails on an undefined variable under strictVariables", () => {
		let result = Liquid.evaluate(parse("{{ user.nope }}"), {
			variables: { user: {} },
			strictVariables: true,
		});
		if (isSuccess(result)) throw new Error("expected a failure");
		expect(result.error).toBeInstanceOf(LiquidRenderError);
		expect(result.error.message).toBe("Undefined variable 'user.nope'");
		expect(result.error.code).toBe("undefined-variable");
		expect(result.error.details).toEqual({ name: "user.nope" });
	});

	test("passes the value through an undefined filter by default and fails under strictFilters", () => {
		expect(toHTML(segments("{{ 'a' | nope }}"))).toBe("a");
		let result = Liquid.evaluate(parse("{{ 'a' | nope }}"), { strictFilters: true });
		expect(isFailure(result)).toBe(true);
	});

	test("writes a filter's error inline, as Liquid does", () => {
		expect(toHTML(segments("{{ 1 | divided_by: 0 }}"))).toBe("Liquid error: divided by 0");
	});

	test("hands each inline error to onError with its code and details", () => {
		let errors: LiquidRenderError[] = [];
		let html = toHTML(
			segments(
				"{{ 1 | divided_by: 0 }}{% render 'nope' %}{% if 1 < 'a' %}{% endif %}{% widget %}",
				{
					onError: (error) => void errors.push(error),
				},
			),
		);
		expect(html).toBe(
			"Liquid error: divided by 0Liquid error: Could not find partial 'nope'" +
				"Liquid error: comparison of Integer with String failedLiquid syntax error: Unknown tag 'widget'",
		);
		expect(errors.map((error) => [error.code, error.details])).toEqual([
			["filter-failed", { name: "divided_by", reason: "divided by 0" }],
			["missing-partial", { name: "nope" }],
			["incomparable", { left: "Integer", right: "String" }],
			["unknown-tag", { name: "widget" }],
		]);
		expect(errors[0]!.position?.start.line).toBe(1);
	});

	test("names a strict filter miss and a reached limit with codes", () => {
		let result = Liquid.evaluate(parse("{{ 'a' | nope }}"), { strictFilters: true });
		if (isSuccess(result)) throw new Error("expected a failure");
		expect([result.error.code, result.error.details]).toEqual([
			"undefined-filter",
			{ name: "nope" },
		]);
		let limited = Liquid.evaluate(parse("{% for i in (1..10) %}x{% endfor %}"), {
			limits: { renderScore: 3 },
		});
		if (isSuccess(limited)) throw new Error("expected a failure");
		expect([limited.error.code, limited.error.details]).toEqual([
			"limit-exceeded",
			{ limit: "renderScore" },
		]);
	});
});

describe("limits", () => {
	test("stops a loop that runs past the render score", () => {
		let result = Liquid.evaluate(parse("{% for i in (1..100000000) %}x{% endfor %}"), {
			limits: { renderScore: 1000 },
		});
		if (isSuccess(result)) throw new Error("expected a failure");
		expect(result.error).toBeInstanceOf(LiquidLimitError);
		expect((result.error as LiquidLimitError).limit).toBe("renderScore");
	});

	test("stops output past its byte limit", () => {
		let result = Liquid.evaluate(parse("{% for i in (1..100) %}0123456789{% endfor %}"), {
			limits: { outputBytes: 100 },
		});
		expect(isFailure(result) && (result.error as LiquidLimitError).limit).toBe("outputBytes");
	});

	test("stops a partial that renders itself forever", () => {
		let partials = { loop: parse("{% render 'loop' %}") };
		let result = Liquid.evaluate(parse("{% render 'loop' %}"), { partials, limits: { depth: 10 } });
		expect(isFailure(result) && (result.error as LiquidLimitError).limit).toBe("depth");
	});

	test("applies the default limits at their exact boundaries", () => {
		/** The limit a run with no `limits` option stopped at, or `ok`. */
		function reached(source: string, options: Liquid.EvaluateOptions = {}): string {
			let result = Liquid.evaluate(parse(source), options);
			return isFailure(result) ? (result.error as LiquidLimitError).limit : "ok";
		}
		/** Partials that each render the next, `count` deep. */
		function chain(count: number): Record<string, Liquid.Template> {
			let partials: Record<string, Liquid.Template> = {};
			for (let index = 0; index < count; index++) {
				partials[`p${index}`] = parse(index + 1 < count ? `{% render 'p${index + 1}' %}` : "end");
			}
			return partials;
		}
		let text = (length: number) => ({ variables: { s: "x".repeat(length) } });

		expect(reached("{% for i in (1..499999) %}x{% endfor %}")).toBe("ok");
		expect(reached("{% for i in (1..500000) %}x{% endfor %}")).toBe("renderScore");
		expect(reached("{{ s }}", text(10_000_000))).toBe("ok");
		expect(reached("{{ s }}", text(10_000_001))).toBe("outputBytes");
		expect(reached("{% assign a = s %}", text(1_000_000))).toBe("ok");
		expect(reached("{% assign a = s %}", text(1_000_001))).toBe("assignScore");
		expect(reached("{% render 'p0' %}", { partials: chain(100) })).toBe("ok");
		expect(reached("{% render 'p0' %}", { partials: chain(101) })).toBe("depth");
	});
});

describe("partials", () => {
	let partials = { card: parse("[{{ item }}|{{ secret }}|{{ site }}]") };

	test("render sees its arguments and globals, never the caller's variables", () => {
		let html = toHTML(
			segments("{% assign secret = 's' %}{% render 'card', item: 1 %}", {
				partials,
				variables: { secret: "v" },
				globals: { site: "g" },
			}),
		);
		expect(html).toBe("[1||g]");
	});

	test("include shares the caller's variables", () => {
		expect(toHTML(segments("{% assign secret = 's' %}{% include 'card' %}", { partials }))).toBe(
			"[|s|]",
		);
	});

	test("writes a missing partial's error inline", () => {
		expect(toHTML(segments("{% render 'nope' %}"))).toBe(
			"Liquid error: Could not find partial 'nope'",
		);
	});
});

describe("custom tags", () => {
	test("run through the handler of their name, with access to their body", () => {
		let tags: Record<string, Liquid.TagHandler> = {
			upper(tag, context) {
				context.write(Liquid.markup(`<${tag.markup}>`));
				context.renderChildren();
				context.write(context.evaluate("name | upcase"));
			},
		};
		let html = toHTML(
			segments("{% upper em %}body {% endupper %}", { tags, variables: { name: "ada" } }),
		);
		expect(html).toBe("<em>body ADA");
	});

	test("without a handler write Liquid's unknown tag error", () => {
		expect(toHTML(segments("{% nope %}"))).toBe("Liquid syntax error: Unknown tag 'nope'");
	});
});

describe("Liquid.walk", () => {
	test("returns the same template when no handler changes anything", () => {
		let template = parse("{% if a %}{{ b }}{% endif %}");
		expect(unwrap(Liquid.walk(template, { output: () => undefined }))).toBe(template);
	});

	test("replaces nodes inside branches", () => {
		let template = parse("{% if true %}{{ b }}{% endif %}");
		let walked = unwrap(
			Liquid.walk(template, {
				output: (node) => ({ type: "text", value: "replaced", position: node.position }),
			}),
		);
		expect(toHTML(unwrap(Liquid.evaluate(walked)))).toBe("replaced");
	});

	test("runs composed handlers in order", () => {
		let template = parse("x");
		let order: string[] = [];
		let visitor = Liquid.compose(
			{ text: () => void order.push("first") },
			{ text: () => void order.push("second") },
		);
		unwrap(Liquid.walk(template, visitor));
		expect(order).toEqual(["first", "second"]);
	});
});

describe("check", () => {
	test("lists unknown filters, partials and tags with their positions", () => {
		let template = parse("{{ a | nope }}\n{% render 'missing' %}\n{% widget %}");
		let problems = check(template, { partials: ["card"], tags: [] });
		expect(problems.map((problem) => [problem.message, problem.position.start.line])).toEqual([
			["Unknown filter 'nope'", 1],
			["Unknown partial 'missing'", 2],
			["Unknown tag 'widget'", 3],
		]);
		expect(problems.map((problem) => [problem.code, problem.details])).toEqual([
			["unknown-filter", { name: "nope" }],
			["unknown-partial", { name: "missing" }],
			["unknown-tag", { name: "widget" }],
		]);
	});

	test("accepts filters the evaluation adds", () => {
		let template = parse("{{ price | money }}");
		expect(check(template, { filters: { money: (input) => input } })).toEqual([]);
	});
});

describe("now", () => {
	test("reads the moment for date: 'now' from the options", () => {
		let now = new Date(2030, 0, 2);
		expect(toHTML(segments("{{ 'now' | date: '%Y-%m-%d' }}", { now }))).toBe("2030-01-02");
	});
});

describe("printing", () => {
	test("prints a hash as JSON and keeps an object's own string form", () => {
		let variables = {
			hash: { a: 1, b: [true, null], c: "x" },
			nested: [{ a: 1 }, "b"],
			date: { toString: () => "custom" },
			drop: { toLiquid: () => "dropped" },
			bare: Object.assign(Object.create(null), { a: 1 }),
		};
		let html = toHTML(
			segments("{{ hash }}|{{ nested }}|{{ date }}|{{ drop }}|{{ bare }}", { variables }),
		);
		expect(html).toBe('{"a":1,"b":[true,null],"c":"x"}|{"a":1}b|custom|dropped|{"a":1}');
	});

	test("prints a hash holding a cycle or a BigInt without throwing", () => {
		let cyclic: Record<string, unknown> = { a: 1 };
		cyclic.self = cyclic;
		let variables = { cyclic, big: { n: 10n } };
		expect(toHTML(segments("{{ cyclic }}|{{ big }}", { variables }))).toBe('{"a":1}|{"n":"10"}');
	});
});

describe("empty values", () => {
	test("keeps a value segment carrying the original value when it prints as nothing", () => {
		let list: unknown[] = [];
		expect(segments("a{{ list }}{{ none }}b", { variables: { list, none: null } })).toEqual([
			{ type: "markup", text: "a" },
			{ type: "value", text: "", value: list },
			{ type: "value", text: "", value: null },
			{ type: "markup", text: "b" },
		]);
	});

	test("leaves the HTML a template writes unchanged", () => {
		expect(toHTML(segments("a{{ list }}{{ none }}{{ '' }}b", { variables: { list: [] } }))).toBe(
			"ab",
		);
	});
});

describe("walk errors", () => {
	test("names a visitor that threw and a removed root with codes", () => {
		let template = parse("x");
		let thrown = Liquid.walk(template, {
			text: () => {
				throw new Error("boom");
			},
		});
		if (isSuccess(thrown)) throw new Error("expected a failure");
		expect(thrown.error).toBeInstanceOf(LiquidWalkError);
		expect([thrown.error.code, thrown.error.details]).toEqual([
			"visitor-failed",
			{ type: "text", reason: "boom" },
		]);
		let removed = Liquid.walk(template.children[0]!, { text: () => null });
		if (isSuccess(removed)) throw new Error("expected a failure");
		expect(removed.error.code).toBe("node-removed");
	});
});

describe("Liquid.plugins", () => {
	/** Prints its input shouted. */
	let shout: Liquid.Filter = (input) => `${String(input).toUpperCase()}!`;

	/** Writes a fixed word. */
	let hello: Liquid.TagHandler = (_tag, context) => context.write(Liquid.markup("hello"));

	test("merges filters, tags and visitors in order, ready for evaluate, compose and check", () => {
		let dropText: Liquid.Visitor = { text: () => null };
		let plugins = unwrap(
			Liquid.plugins({ filters: { shout } }, { tags: { hello }, visitors: [dropText] }),
		);
		let template = parse("x{{ 'a' | shout }}{% hello %}");

		expect(check(template, plugins)).toEqual([]);
		let walked = unwrap(Liquid.walk(template, Liquid.compose(...plugins.visitors)));
		expect(toHTML(unwrap(Liquid.evaluate(walked, { variables: {}, ...plugins })))).toBe("A!hello");
	});

	test("fails on a filter or tag two plugins define, naming it", () => {
		let filter = Liquid.plugins({ filters: { shout } }, { filters: { shout } });
		if (isSuccess(filter)) throw new Error("expected a failure");
		expect(filter.error).toBeInstanceOf(LiquidPluginError);
		expect([filter.error.code, filter.error.details]).toEqual([
			"duplicate-filter",
			{ name: "shout" },
		]);

		let tag = Liquid.plugins({ tags: { hello } }, { tags: { hello } });
		if (isSuccess(tag)) throw new Error("expected a failure");
		expect([tag.error.code, tag.error.details]).toEqual(["duplicate-tag", { name: "hello" }]);
	});

	test("lets a later plugin replace a name it lists in overrides", () => {
		let whisper: Liquid.Filter = (input) => String(input).toLowerCase();
		let plugins = unwrap(
			Liquid.plugins({ filters: { shout } }, { filters: { shout: whisper }, overrides: ["shout"] }),
		);
		expect(toHTML(segments("{{ 'A' | shout }}", { ...plugins }))).toBe("a");
	});
});

describe("hostile input", () => {
	/** Runs `work` and reports how long it took, in milliseconds. */
	function timed(work: () => void): number {
		let start = performance.now();
		work();
		return performance.now() - start;
	}

	test("strip_html drops script and style blocks written in any case", () => {
		let html = "a<SCRIPT>alert(1)</SCRIPT>b<Style>p{}</sTyLe>c<!-- x -->d<p>e</p>";
		expect(toHTML(segments("{{ html | strip_html }}", { variables: { html } }))).toBe("abcde");
	});

	test("strip_html leaves no tag behind when blocks nest inside each other", () => {
		let html = "<scr<script>x</script>ipt>alert(1)</script>";
		let stripped = toHTML(segments("{{ html | strip_html | json }}", { variables: { html } }));
		expect(stripped).not.toMatch(/&lt;script/i);
	});

	test("strip_html reads unclosed blocks in linear time", () => {
		let html = "<script<!--<style".repeat(50_000);
		expect(timed(() => segments("{{ html | strip_html }}", { variables: { html } }))).toBeLessThan(
			500,
		);
	});

	test("an unclosed comment body reads in linear time", () => {
		let source = `{% comment %}{%${"\t".repeat(300_000)}`;
		expect(timed(() => Liquid.parse(source))).toBeLessThan(500);
	});

	test("an unclosed doc body reads in linear time", () => {
		let source = `{% doc %}${"{%a".repeat(100_000)}%}`;
		expect(timed(() => Liquid.parse(source))).toBeLessThan(500);
	});

	test("a date format of many zero flags formats in linear time", () => {
		let format = `%${"0".repeat(300_000)}`;
		expect(timed(() => segments(`{{ 0 | date: format }}`, { variables: { format } }))).toBeLessThan(
			500,
		);
	});

	test("a zero flag still pads to the width after it", () => {
		expect(toHTML(segments("{{ 0 | date: '%010s' }}"))).toBe("0000000000");
	});
});
