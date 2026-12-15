/**
 * Every case the liquid benchmarks time against LiquidJS and LiquidScript, all rendering
 * synchronously to a string with partials from memory: parsing templates, rendering a parsed
 * template many times, and parsing and rendering once. `bun run bench --only liquid`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";
import type { Environment as LiquidScriptEnvironment, Template } from "liquidscript";

import { defineCase } from "@sdxc/bench";
import { unwrap } from "@sdxc/result";
import { Liquid as LiquidJS } from "liquidjs";
import { Environment, ObjectLoader } from "liquidscript";

import type { Liquid as Ours } from "../src/index.js";

import { toHTML } from "../src/html/index.js";
import { Liquid } from "../src/index.js";

import {
	COMMENTS,
	commentData,
	GREETING,
	greetingData,
	gridData,
	PRODUCT_CARD,
	PRODUCT_GRID,
	STATUS_PAGE,
	statusData,
} from "./templates.js";

/** How many items each page's loop renders. */
const ITEMS = 300;

/** How many times a page renders in one call, so a call lasts a few milliseconds. */
const RENDERS = 10;

/** How many times the parsing case parses its set of templates in one call. */
const PARSES = 100;

/** How many times the greeting renders in one call, a sub-microsecond render. */
const GREETINGS = 10_000;

/** Every template a site might hold, parsed together by the parsing case. */
const SOURCES = [GREETING, STATUS_PAGE, PRODUCT_GRID, PRODUCT_CARD, COMMENTS];

/** Keeps one character of every rendered string observable, so a rope is flattened in the call. */
const SINK = { read: 0 };

/** LiquidJS with its parse cache off, so parsing is measured as parsing. */
const LIQUIDJS = new LiquidJS({ cache: false });

/** LiquidJS reading `render` partials from memory and keeping them parsed. */
const LIQUIDJS_PARTIALS = new LiquidJS({ cache: true, templates: { card: PRODUCT_CARD } });

/**
 * LiquidScript's loader from memory, keeping each partial parsed after its first load, as
 * this package takes partials parsed and LiquidJS caches them.
 */
class ParsedPartials extends ObjectLoader {
	/** Partials parsed so far, by name. */
	private parsed = new Map<string, Template>();

	/** Loads a partial, parsing it on its first load only. */
	override loadSync(env: LiquidScriptEnvironment, name: string): Template {
		let template = this.parsed.get(name);
		if (!template) {
			template = super.loadSync(env, name);
			this.parsed.set(name, template);
		}
		return template;
	}
}

/** LiquidScript with partials from memory; `parse` never caches. */
const LIQUIDSCRIPT = new Environment({ loader: new ParsedPartials({ card: PRODUCT_CARD }) });

/** The partials this package takes, parsed on first use. */
const PARTIALS: { parsed?: Record<string, Ours.Template> } = {};

/** Parses a template this suite knows to be valid. */
function unwrapParse(source: string): Ours.Template {
	return unwrap(Liquid.parse(source));
}

/** Renders a parsed template with this package's HTML renderer. */
function render(template: Ours.Template, variables: Record<string, unknown>): string {
	PARTIALS.parsed ??= { card: unwrapParse(PRODUCT_CARD) };
	return toHTML(unwrap(Liquid.evaluate(template, { variables, partials: PARTIALS.parsed })));
}

/** Reads the first character of a rendered string and returns the string. */
function observe(html: string): string {
	SINK.read += html.charCodeAt(0);
	return html;
}

/**
 * Compares rendered strings with `"` escaped one way (this package writes Ruby's `&quot;`, both
 * rivals `&#34;`) and whole floats printed as JavaScript prints them (`99` for the `99.0`
 * LiquidScript keeps from Ruby). Outputs that are not strings (parsed templates) pass.
 */
function verify(output: unknown, reference: unknown): string | undefined {
	if (typeof output !== "string" || typeof reference !== "string") return undefined;
	let one = output.replaceAll("&#34;", "&quot;").replace(/(\d)\.0(?!\d)/g, "$1");
	if (one === reference) return undefined;
	let at = 0;
	while (one[at] === reference[at]) at++;
	return `renders ${JSON.stringify(one.slice(at, at + 40))} where the reference has ${JSON.stringify(reference.slice(at, at + 40))}`;
}

/** Parsing every template of {@link SOURCES}, {@link PARSES} times. */
const PARSE_CASE: BenchCase = defineCase({
	name: `parse ${SOURCES.length} templates ×${PARSES}`,
	input: () => JSON.parse(JSON.stringify(SOURCES)) as string[],
	libraries: [
		{
			name: "@sdxc/liquid",
			run: (sources: string[]) => parseAll(sources, (source) => unwrapParse(source)),
		},
		{
			name: "liquidjs",
			package: "liquidjs",
			run: (sources: string[]) => parseAll(sources, (source) => LIQUIDJS.parse(source)),
		},
		{
			name: "liquidscript",
			package: "liquidscript",
			run: (sources: string[]) => parseAll(sources, (source) => LIQUIDSCRIPT.parse(source)),
		},
	],
});

/** Parses every source {@link PARSES} times and returns the last pass. */
function parseAll(sources: string[], parse: (source: string) => unknown): unknown[] {
	let parsed: unknown[] = [];
	for (let pass = 0; pass < PARSES; pass++) parsed = sources.map(parse);
	return parsed;
}

/** What a rendering case hands every library: the source and its variables. */
interface Page {
	source: string;
	variables: Record<string, unknown>;
}

/**
 * Rendering one parsed template, as a server that keeps its templates parsed does on every
 * request; each library parses once, outside the timed calls.
 */
function renderCase(name: string, page: () => Page, partials = false): BenchCase {
	let engine = partials ? LIQUIDJS_PARTIALS : LIQUIDJS;
	return defineCase({
		name: `${name} ×${RENDERS}`,
		input: page,
		libraries: [
			{
				name: "@sdxc/liquid",
				run: once((input: Page) => {
					let template = unwrapParse(input.source);
					return () => renders(() => render(template, input.variables));
				}),
			},
			{
				name: "liquidjs",
				package: "liquidjs",
				run: once((input: Page) => {
					let template = engine.parse(input.source);
					return () => renders(() => engine.renderSync(template, input.variables) as string);
				}),
			},
			{
				name: "liquidscript",
				package: "liquidscript",
				run: once((input: Page) => {
					let template = LIQUIDSCRIPT.parse(input.source);
					return () => renders(() => template.renderSync(input.variables));
				}),
			},
		],
	});
}

/** Renders a page {@link RENDERS} times, reading every string, and returns the last. */
function renders(render: () => string): string {
	let html = "";
	for (let index = 0; index < RENDERS; index++) html = observe(render());
	return html;
}

/** Builds a call's work from its input on the first call, then reuses it. */
function once<Input>(prepare: (input: Input) => () => unknown): (input: Input) => unknown {
	let call: (() => unknown) | undefined;
	return (input) => {
		call ??= prepare(input);
		return call();
	};
}

/** Rendering the greeting {@link GREETINGS} times, the cost of a template filling one line. */
const GREETING_CASE: BenchCase = defineCase({
	name: `render a greeting ×${GREETINGS.toLocaleString("en")}`,
	input: (): Page => ({ source: GREETING, variables: greetingData() }),
	libraries: [
		{
			name: "@sdxc/liquid",
			run: once((input: Page) => {
				let template = unwrapParse(input.source);
				return () => repeat(() => render(template, input.variables));
			}),
		},
		{
			name: "liquidjs",
			package: "liquidjs",
			run: once((input: Page) => {
				let template = LIQUIDJS.parse(input.source);
				return () => repeat(() => LIQUIDJS.renderSync(template, input.variables) as string);
			}),
		},
		{
			name: "liquidscript",
			package: "liquidscript",
			run: once((input: Page) => {
				let template = LIQUIDSCRIPT.parse(input.source);
				return () => repeat(() => template.renderSync(input.variables));
			}),
		},
	],
});

/** Renders {@link GREETINGS} times, reading every string, and returns the last. */
function repeat(render: () => string): string {
	let html = "";
	for (let index = 0; index < GREETINGS; index++) html = observe(render());
	return html;
}

/** Parsing and rendering a page on every render, as a template rendered once or never cached is. */
const ONE_SHOT_CASE: BenchCase = defineCase({
	name: `parse and render a status page, ${ITEMS} monitors ×${RENDERS}`,
	input: (): Page => ({ source: STATUS_PAGE, variables: statusData(ITEMS) }),
	libraries: [
		{
			name: "@sdxc/liquid",
			run: (input: Page) => renders(() => render(unwrapParse(input.source), input.variables)),
		},
		{
			name: "liquidjs",
			package: "liquidjs",
			run: (input: Page) =>
				renders(() => LIQUIDJS.parseAndRenderSync(input.source, input.variables) as string),
		},
		{
			name: "liquidscript",
			package: "liquidscript",
			run: (input: Page) =>
				renders(() => LIQUIDSCRIPT.parse(input.source).renderSync(input.variables)),
		},
	],
});

export const SUITE: Suite = {
	layout: "tables",
	verify,
	cases: [
		PARSE_CASE,
		renderCase(`render a status page, ${ITEMS} monitors`, () => ({
			source: STATUS_PAGE,
			variables: statusData(ITEMS),
		})),
		renderCase(
			`render a product grid, ${ITEMS} cards through a partial`,
			() => ({ source: PRODUCT_GRID, variables: gridData(ITEMS) }),
			true,
		),
		renderCase(`render ${ITEMS} comments, every value escaped`, () => ({
			source: COMMENTS,
			variables: commentData(ITEMS),
		})),
		GREETING_CASE,
		ONE_SHOT_CASE,
	],
};
