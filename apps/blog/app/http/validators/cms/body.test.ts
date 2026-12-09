/**
 * Tests the CMS body fields: the editor's document posted as JSON is checked and stored as
 * Markdown, a malformed one is refused, and the textarea's Markdown passes through.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseSafe } from "remix/data-schema";
import { describe, expect, test } from "vitest";

import { NoteSchema } from "~/app/http/validators/cms/short-post";
import { editorDocument } from "~/app/services/editor-document";

describe("NoteSchema body", () => {
	test("stores the editor's document as Markdown", () => {
		let result = parseSafe(NoteSchema, {
			content: "",
			content_document: editorDocument("A **bold** [link](/a).\n"),
		});
		expect(result).toEqual({ success: true, value: { content: "A **bold** [link](/a).\n" } });
	});

	test("keeps the textarea's Markdown when no document is posted", () => {
		let result = parseSafe(NoteSchema, { content: "Plain *text*\n" });
		expect(result).toEqual({ success: true, value: { content: "Plain *text*\n" } });
	});

	test.each([
		["text that is no JSON", "# Title"],
		["JSON that is no document", '{"type":"paragraph","children":[]}'],
		[
			"a block inside a paragraph",
			'{"type":"document","children":[{"type":"paragraph","children":[{"type":"list","ordered":false,"tight":true,"children":[]}]}]}',
		],
	])("refuses %s", (_, content_document) => {
		expect(parseSafe(NoteSchema, { content: "", content_document }).success).toBe(false);
	});
});
