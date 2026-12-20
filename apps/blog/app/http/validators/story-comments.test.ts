/**
 * Tests the comment form's rules: text is trimmed and must say something within the length
 * cap, a paragraph is named by its page anchor, and the thread's query takes known notices only.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { describe, expect, test } from "vitest";

import { CommentThreadQuerySchema, NewCommentSchema } from "~/app/http/validators/story-comments";
import { COMMENT_MAX_LENGTH } from "~/app/services/stories/comment-moderation";

describe("NewCommentSchema", () => {
	test("trims the text and reads the paragraph's anchor", async () => {
		let parsed = await validate({ body: "  Lovely.  ", block: "p-3kq9" }, NewCommentSchema);
		expect(isSuccess(parsed) && parsed.data).toEqual({
			body: "Lovely.",
			block: "p-3kq9",
			view: "reading",
		});
	});

	test.each([
		["blank text", { body: "   " }],
		["text over the cap", { body: "a".repeat(COMMENT_MAX_LENGTH + 1) }],
		["a paragraph that is not an anchor", { body: "Hi", block: "../x" }],
	])("refuses %s", async (_, input) => {
		expect(isFailure(await validate(input, NewCommentSchema))).toBe(true);
	});
});

describe("CommentThreadQuerySchema", () => {
	test("takes a known notice and refuses any other text", async () => {
		expect(isSuccess(await validate({ notice: "held" }, CommentThreadQuerySchema))).toBe(true);
		expect(isFailure(await validate({ notice: "<b>" }, CommentThreadQuerySchema))).toBe(true);
	});
});
