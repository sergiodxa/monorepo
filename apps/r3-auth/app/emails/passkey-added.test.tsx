/**
 * Tests for the passkey-added notice: it names the passkey and links to the page that
 * removes it, on the production host.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import emails from "~/app/emails";
import { mail } from "~/app/initializers/mail";

describe("the passkey-added notice", () => {
	test("names the passkey and links to the passkeys page", async () => {
		let { html, text } = unwrap(
			await mail.render(emails.passkeyAdded, { props: { name: "Safari on iOS" } }),
		);

		expect(text).toContain("Safari on iOS");
		expect(html).toContain("https://auth.sergiodxa.com/account/passkeys");
	});
});
