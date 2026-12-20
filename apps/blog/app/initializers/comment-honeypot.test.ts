/**
 * Tests the comment honeypot's timing: a form sent within seconds of opening is refused as a
 * script's, one sent after a pause passes, and one older than a day has expired.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { COMMENT_FORM_MAX_AGE, commentHoneypot } from "~/app/initializers/comment-honeypot";

/** A form carrying the issued token and an empty trap, as a reader's browser sends it. */
function formOf(fields: { tokenField: string; token: string; trapField: string }): FormData {
	let form = new FormData();
	form.set(fields.tokenField, fields.token);
	form.set(fields.trapField, "");
	return form;
}

describe("commentHoneypot", () => {
	let honeypot = commentHoneypot("secret");

	test("refuses a comment sent a moment after the form opened", async () => {
		let fields = unwrap(await honeypot.issue());
		let outcome = await honeypot.verify(formOf(fields));
		expect(isFailure(outcome) && outcome.error.code).toBe("too-fast");
	});

	test("accepts a comment sent after a pause", async () => {
		let fields = unwrap(await honeypot.issue({ now: new Date(Date.now() - 10_000) }));
		expect(isSuccess(await honeypot.verify(formOf(fields)))).toBe(true);
	});

	test("refuses a form older than a day", async () => {
		let opened = new Date(Date.now() - (COMMENT_FORM_MAX_AGE + 60) * 1000);
		let fields = unwrap(await honeypot.issue({ now: opened }));
		let outcome = await honeypot.verify(formOf(fields));
		expect(isFailure(outcome) && outcome.error.code).toBe("expired");
	});

	test("refuses a token signed under another session secret", async () => {
		let fields = unwrap(
			await commentHoneypot("other").issue({ now: new Date(Date.now() - 10_000) }),
		);
		expect(isFailure(await honeypot.verify(formOf(fields)))).toBe(true);
	});
});
