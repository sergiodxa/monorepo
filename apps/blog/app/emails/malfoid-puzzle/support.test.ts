/**
 * The Malfoid Puzzle support email, rendered through the site's email registry: the subject
 * reads as a triage label, and a request the spam filter doubted says so before the message.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import emails from "~/app/emails";
import { mail } from "~/app/initializers/mail";

/** A complete request, as the form's validator produces one. */
const REQUEST = {
	name: "",
	email: "ada@example.com",
	topic: "Saving or sharing",
	platform: "iPhone",
	osVersion: "",
	appVersion: "",
	message: "Save says it can't add the picture to Photos.",
};

describe("Malfoid Puzzle support email", () => {
	test("leads the subject with the topic and the device", async () => {
		let rendered = unwrap(
			await mail.render(emails.malfoidPuzzle.support, { props: { request: REQUEST } }),
		);

		expect(rendered.subject).toBe("[Malfoid Puzzle] Saving or sharing on iPhone");
		expect(rendered.text).toContain("Not provided");
	});

	test("names the Malfoid Puzzle support form in the footer", async () => {
		let rendered = unwrap(
			await mail.render(emails.malfoidPuzzle.support, { props: { request: REQUEST } }),
		);

		expect(rendered.text).toContain("sergiodxa.com/apps/malfoid/puzzle/support");
	});

	test("flags a request the spam filter was unsure about, with its signals", async () => {
		let flagged = { score: 6, signals: [{ check: "links.count", score: 6, detail: "4 links" }] };
		let rendered = unwrap(
			await mail.render(emails.malfoidPuzzle.support, { props: { request: REQUEST, flagged } }),
		);

		expect(rendered.subject).toBe("[Possible spam] [Malfoid Puzzle] Saving or sharing on iPhone");
		expect(rendered.text).toContain("links.count");
	});
});
