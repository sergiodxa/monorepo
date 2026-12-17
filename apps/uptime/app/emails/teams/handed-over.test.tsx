/**
 * Tests the email a team's new owner gets, as the registry composes it: it names the team, says
 * who pays for its checks from here on, and leads to the one thing to do next. It never carries
 * the previous owner's address, which is being erased as it goes out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@sdxc/mail";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import emails from "~/app/emails";
import { mail } from "~/app/initializers/mail";

const URL = "https://uptime.sergiodxa.com/app/acme/checkout";

/** Composes the email with a real translator, so a missing locale key fails the test. */
async function makeEmail(subscribed: boolean) {
	return unwrap(
		await mail.compose(emails.teams.handedOver, {
			to: "colleague@example.com",
			props: { team: "Acme", subscribed, url: URL },
		}),
	);
}

describe("teams.handedOver email", () => {
	test("names the team in its subject and both body parts", async () => {
		let email = await makeEmail(false);
		let { html, text } = await render(email.body());

		expect(email.subject).toBe("Acme on Uptime is now yours");
		for (let part of [html, text]) {
			expect(part).toContain("deleted their Uptime account");
			expect(part).toContain(URL);
			expect(part).not.toContain("@example.com");
		}
	});

	test("asks someone without a subscription to subscribe, since the checks are paused", async () => {
		let { text } = await render((await makeEmail(false)).body());

		expect(text).toContain("Scheduled checks are paused");
		expect(text).toContain("Subscribe");
	});

	test("tells a subscriber that the checks are now part of what they pay", async () => {
		let { text } = await render((await makeEmail(true)).body());

		expect(text).toContain("part of what you pay");
		expect(text).not.toContain("paused");
	});
});
