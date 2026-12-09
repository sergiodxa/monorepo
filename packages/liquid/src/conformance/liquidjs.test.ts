/**
 * Differential conformance: every template here renders through this package and
 * through LiquidJS, and the two strings must match. Cases where LiquidJS departs from
 * Ruby's Liquid, which this package follows, carry the expected output instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";
import { Liquid as LiquidJS } from "liquidjs";
import { describe, expect, test } from "vitest";

import { toHTML } from "../html/index.js";
import { Liquid } from "../index.js";

import { CASES, PARTIALS } from "./liquidjs-cases.js";

/** LiquidJS configured like Ruby's defaults for the cases below. */
const LIQUIDJS = new LiquidJS({
	templates: { card: "<i>{{ item }}{{ x }}</i>", row: "[{{ row }}]" },
});

describe.each(Object.entries(CASES))("%s", (_, cases) => {
	test.each(cases)("$source", ({ source, variables = {}, ruby }) => {
		let template = Liquid.parse(source);
		if (isFailure(template)) throw template.error;
		let partials = Object.fromEntries(
			Object.entries(PARTIALS).map(([name, text]) => {
				let parsed = Liquid.parse(text);
				if (isFailure(parsed)) throw parsed.error;
				return [name, parsed.data];
			}),
		);
		let result = Liquid.evaluate(template.data, { variables, partials });
		if (isFailure(result)) throw result.error;
		let expected = ruby ?? LIQUIDJS.parseAndRenderSync(source, variables);
		expect(toHTML(result.data)).toBe(expected);
	});
});
