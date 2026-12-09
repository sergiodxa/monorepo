/**
 * Throughput of this package against LiquidJS and LiquidScript, the TypeScript Liquid engines,
 * on the same templates rendered synchronously with partials from memory: parsing alone,
 * rendering a parsed template, and both in one call. Run with `vp test bench --run --project packages packages/liquid/bench`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Environment as LiquidScriptEnvironment, Template } from "liquidscript";

import { unwrap } from "@sdxc/result";
import { Liquid as LiquidJS } from "liquidjs";
import { Environment, ObjectLoader } from "liquidscript";
import { bench, describe } from "vitest";

import { toHTML } from "../src/html/index.js";
import { Liquid } from "../src/index.js";

import { DATA, GREETING, PRODUCT_CARD, PRODUCT_GRID, STATUS_PAGE } from "./templates.js";

/** How long each library runs per case. */
const BENCH_TIME_MS = 1_000;

/** LiquidJS with its parse cache off, so parse benchmarks measure parsing. */
const LIQUIDJS = new LiquidJS({ cache: false });

/** LiquidJS reading `render` partials from memory, the way this package takes them. */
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

/** The cases: a name, the source, its variables and the partials it renders. */
const CASES = [
	{ name: "greeting", source: GREETING, variables: DATA.greeting, partials: {} },
	{ name: "status page", source: STATUS_PAGE, variables: DATA.status, partials: {} },
	{
		name: "product grid with partials",
		source: PRODUCT_GRID,
		variables: DATA.grid,
		partials: { card: PRODUCT_CARD },
	},
];

/**
 * Fails the run when the libraries render a case differently, so every library is measured
 * doing the same work. Floats are compared as JavaScript prints them, `99` for Ruby's `99.0`.
 */
function assertSameOutput(name: string, outputs: Record<string, string>): void {
	let [first, ...rest] = Object.entries(outputs).map(
		([library, html]) => [library, html.replace(/(\d)\.0(?!\d)/g, "$1")] as const,
	);
	for (let [library, html] of rest) {
		if (html !== first![1]) throw new Error(`${library} renders ${name} unlike ${first![0]}`);
	}
}

for (let item of CASES) {
	let template = unwrap(Liquid.parse(item.source));
	let partials = Object.fromEntries(
		Object.entries(item.partials).map(([name, source]) => [name, unwrap(Liquid.parse(source))]),
	);
	let engine = Object.keys(item.partials).length ? LIQUIDJS_PARTIALS : LIQUIDJS;
	let theirs = engine.parse(item.source);
	let scripted = LIQUIDSCRIPT.parse(item.source);

	assertSameOutput(item.name, {
		"@sdxc/liquid": toHTML(
			unwrap(Liquid.evaluate(template, { variables: item.variables, partials })),
		),
		liquidjs: engine.renderSync(theirs, item.variables),
		liquidscript: scripted.renderSync(item.variables),
	});

	describe(`${item.name}: parse`, () => {
		bench("@sdxc/liquid", () => void Liquid.parse(item.source), { time: BENCH_TIME_MS });
		bench("liquidjs", () => void LIQUIDJS.parse(item.source), { time: BENCH_TIME_MS });
		bench("liquidscript", () => void LIQUIDSCRIPT.parse(item.source), { time: BENCH_TIME_MS });
	});

	describe(`${item.name}: render a parsed template`, () => {
		bench(
			"@sdxc/liquid",
			() => void toHTML(unwrap(Liquid.evaluate(template, { variables: item.variables, partials }))),
			{ time: BENCH_TIME_MS },
		);
		bench("liquidjs", () => void engine.renderSync(theirs, item.variables), {
			time: BENCH_TIME_MS,
		});
		bench("liquidscript", () => void scripted.renderSync(item.variables), {
			time: BENCH_TIME_MS,
		});
	});

	describe(`${item.name}: parse and render`, () => {
		bench(
			"@sdxc/liquid",
			() =>
				void toHTML(
					unwrap(
						Liquid.evaluate(unwrap(Liquid.parse(item.source)), {
							variables: item.variables,
							partials,
						}),
					),
				),
			{ time: BENCH_TIME_MS },
		);
		bench("liquidjs", () => void engine.parseAndRenderSync(item.source, item.variables), {
			time: BENCH_TIME_MS,
		});
		bench("liquidscript", () => void LIQUIDSCRIPT.parse(item.source).renderSync(item.variables), {
			time: BENCH_TIME_MS,
		});
	});
}
