/**
 * Tests for the parse entry point: `parse` and `frontmatter` read a document on their own,
 * and return exactly what `Markdown.parse` and `Markdown.frontmatter` return for the same
 * source, so either import reads Markdown the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import * as s from "@remix-run/data-schema";
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { Markdown } from "../index.js";

import { frontmatter, parse } from "./index.js";

/** A post with frontmatter and a body that reaches block and inline syntax. */
const SOURCE = "---\ntitle: Hello\n---\n\n# Hello\n\nSome *emphasis* and `code`.\n";

/** The frontmatter schema for {@link SOURCE}. */
const FRONTMATTER = s.object({ title: s.string() });

describe("parse", () => {
	test("reads frontmatter and body without the class", () => {
		let parsed = unwrap(parse(SOURCE, { frontmatter: FRONTMATTER }));
		expect(parsed.frontmatter.title).toBe("Hello");
		expect(parsed.document.children.map((node) => node.type)).toEqual(["heading", "paragraph"]);
	});

	test("returns what Markdown.parse returns", () => {
		expect(parse(SOURCE, { frontmatter: FRONTMATTER })).toEqual(
			Markdown.parse(SOURCE, { frontmatter: FRONTMATTER }),
		);
	});

	test("fails on frontmatter the schema refuses", () => {
		let result = parse("---\ntitle: 1\n---\n", { frontmatter: FRONTMATTER });
		expect(isFailure(result)).toBe(true);
	});
});

describe("frontmatter", () => {
	test("reads only the frontmatter block", () => {
		let read = unwrap(frontmatter(SOURCE, { frontmatter: FRONTMATTER }));
		expect(read.frontmatter.title).toBe("Hello");
	});

	test("returns what Markdown.frontmatter returns", () => {
		expect(frontmatter(SOURCE, { frontmatter: FRONTMATTER })).toEqual(
			Markdown.frontmatter(SOURCE, { frontmatter: FRONTMATTER }),
		);
	});
});
