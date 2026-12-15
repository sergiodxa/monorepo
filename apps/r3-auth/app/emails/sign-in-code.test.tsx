/**
 * Tests for the sign-in code message: the code reaches the subject and both body parts, and
 * the lifetime quoted is the one it was rendered with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import emails from "~/app/emails";
import { mail } from "~/app/initializers/mail";

/** Renders the message with everything held fixed. */
async function build() {
	return unwrap(await mail.render(emails.signInCode, { props: { code: "042817", minutes: 10 } }));
}

describe("the sign-in code message", () => {
	test("carries the code in the subject and both body parts", async () => {
		let { subject, html, text } = await build();

		expect(subject).toContain("042817");
		expect(html).toContain("042817");
		expect(text).toContain("042817");
	});

	test("quotes the lifetime it was rendered with", async () => {
		let { text } = await build();

		expect(text).toContain("10 minutes");
	});
});
