/**
 * Tests for the walk entry point: `walk` and `compose` transform a tree built by hand, as
 * an editor posts one, and return exactly what `Markdown.walk` and `Markdown.compose`
 * return for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import * as s from "@remix-run/data-schema";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { Markdown } from "../index.js";
import { documentSchema } from "../schema/index.js";

import { compose, walk } from "./index.js";

/** A document as an editor posts it: JSON without positions, never parsed from a source. */
const DOCUMENT = s.parse(documentSchema, {
	type: "document",
	children: [
		{ type: "heading", level: 1, attributes: {}, children: [{ type: "text", value: "Hello" }] },
		{ type: "code", language: "ts", content: "let x = 1;\n", attributes: {} },
	],
});

/** Drops every code block. */
const DROP_CODE = { code: () => null } satisfies Markdown.Visitor;

/** Uppercases every text node. */
const SHOUT = {
	text: (node: Markdown.Text) => ({ ...node, value: node.value.toUpperCase() }),
} satisfies Markdown.Visitor;

describe("walk", () => {
	test("rewrites a tree built without the parser", () => {
		let walked = unwrap(walk(DOCUMENT, DROP_CODE));
		expect(walked.children.map((node) => node.type)).toEqual(["heading"]);
	});

	test("returns what Markdown.walk returns", () => {
		expect(walk(DOCUMENT, DROP_CODE)).toEqual(Markdown.walk(DOCUMENT, DROP_CODE));
	});
});

describe("compose", () => {
	test("runs every visitor in one walk", () => {
		let walked = unwrap(walk(DOCUMENT, compose(DROP_CODE, SHOUT)));
		expect(walked.children).toMatchObject([
			{ type: "heading", children: [{ type: "text", value: "HELLO" }] },
		]);
		expect(walked.children).toHaveLength(1);
	});

	test("returns what Markdown.compose returns", () => {
		expect(walk(DOCUMENT, compose(DROP_CODE, SHOUT))).toEqual(
			Markdown.walk(DOCUMENT, Markdown.compose(DROP_CODE, SHOUT)),
		);
	});
});
