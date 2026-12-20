/**
 * Tests the moderation screen's input: an unknown queue falls back to the pending one, and a
 * decision must be one the screen offers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { describe, expect, test } from "vitest";

import { CommentDecisionSchema, CommentQueueSchema } from "~/app/http/validators/cms/comment";

describe("comment moderation input", () => {
	test("shows the pending queue when none is named", async () => {
		let parsed = await validate({}, CommentQueueSchema);
		expect(isSuccess(parsed) && parsed.data.status).toBe("pending");
	});

	test("refuses a decision the screen does not offer", async () => {
		expect(isFailure(await validate({ decision: "ban" }, CommentDecisionSchema))).toBe(true);
		expect(isSuccess(await validate({ decision: "spam" }, CommentDecisionSchema))).toBe(true);
	});
});
