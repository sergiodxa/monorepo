/**
 * Proves `check` validates a registered component's literal attributes against its
 * schema at save time, skips values Liquid writes, and reports missing attributes only
 * when the whole attribute list is literal text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { StandardSchemaV1 } from "@standard-schema/spec";

import * as s from "@remix-run/data-schema";
import * as coerce from "@remix-run/data-schema/coerce";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { Liquid } from "../index.js";

import { check } from "./check.js";

/** A card whose `size` is a number and whose `tone` is required text. */
const CARD = {
	attributes: s.object({ size: coerce.number(), tone: s.string() }),
};

/** Checks `source` with the card registered as `status-card`. */
function problems(source: string): ReturnType<typeof check> {
	return check(unwrap(Liquid.parse(source)), { components: { "status-card": CARD } });
}

describe("check components", () => {
	test("accepts literal attributes the schema passes", () => {
		expect(problems('<status-card size="3" tone=ok></status-card>')).toEqual([]);
	});

	test("reports a literal value the schema rejects, at the opening tag", () => {
		let found = problems('{% if a %}x{% endif %}\n  <status-card size="big" tone="ok">');

		expect(found).toEqual([
			{
				code: "invalid-attributes",
				details: { element: "status-card", path: "size", issue: "Expected number" },
				message: "Invalid attributes for <status-card>: size: Expected number",
				position: {
					start: { line: 2, column: 3, offset: 25 },
					end: { line: 2, column: 37, offset: 59 },
				},
			},
		]);
	});

	test("reports a missing attribute when every attribute is literal", () => {
		let found = problems('<Status-Card size="3">');

		expect(found.map((problem) => problem.message)).toEqual([
			"Invalid attributes for <status-card>: tone: Expected string",
		]);
	});

	test("skips attributes Liquid writes and the missing ones it may supply", () => {
		expect(problems('<status-card size="{{ n }}">')).toEqual([]);
		expect(problems("<status-card size=3 {% if t %}tone=ok{% endif %}>")).toEqual([]);
		expect(problems("<status-card {{ attrs | raw }}>")).toEqual([]);
	});

	test("still reports a literal value beside an attribute Liquid writes", () => {
		let found = problems('<status-card tone="{{ t }}" size="big">');

		expect(found.map((problem) => problem.message)).toEqual([
			"Invalid attributes for <status-card>: size: Expected number",
		]);
	});

	test("decodes entities and ignores comments, scripts and unregistered elements", () => {
		expect(problems('<status-card size="&#51;" tone="a &amp; b">')).toEqual([]);
		expect(problems("<!-- <status-card> --><script>'<status-card>'</script>")).toEqual([]);
		expect(problems("<other-card></other-card>")).toEqual([]);
	});

	test("reports an asynchronous schema", () => {
		let attributes: StandardSchemaV1 = {
			"~standard": { version: 1, vendor: "test", validate: async (value) => ({ value }) },
		};
		let template = unwrap(Liquid.parse("<status-card>"));

		expect(
			check(template, { components: { "status-card": { attributes } } }).map((p) => p.message),
		).toEqual(["The <status-card> attribute schema is asynchronous"]);
	});
});
