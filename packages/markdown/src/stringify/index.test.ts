/**
 * Tests for the stringify entry point: `stringify` writes a tree built by hand, as an
 * editor posts one, and returns exactly what `Markdown.stringify` returns for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import * as s from "@remix-run/data-schema";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { Markdown } from "../index.js";
import { documentSchema } from "../schema/index.js";

import { stringify } from "./index.js";

/** A document as an editor posts it: JSON without positions, never parsed from a source. */
const DOCUMENT = s.parse(documentSchema, {
	type: "document",
	children: [
		{ type: "heading", level: 1, attributes: {}, children: [{ type: "text", value: "Hello" }] },
		{
			type: "paragraph",
			attributes: {},
			children: [
				{ type: "text", value: "Some " },
				{ type: "emphasis", children: [{ type: "text", value: "emphasis" }] },
				{ type: "text", value: "." },
			],
		},
	],
});

describe("stringify", () => {
	test("writes a tree built without the parser", () => {
		expect(unwrap(stringify(DOCUMENT))).toBe("# Hello\n\nSome _emphasis_.\n");
	});

	test("prepends frontmatter as a YAML block", () => {
		expect(unwrap(stringify(DOCUMENT, { frontmatter: { title: "Hello" } }))).toBe(
			"---\ntitle: Hello\n---\n\n# Hello\n\nSome _emphasis_.\n",
		);
	});

	test("returns what Markdown.stringify returns", () => {
		expect(stringify(DOCUMENT, { frontmatter: { title: "Hello" } })).toEqual(
			Markdown.stringify(DOCUMENT, { frontmatter: { title: "Hello" } }),
		);
	});
});
