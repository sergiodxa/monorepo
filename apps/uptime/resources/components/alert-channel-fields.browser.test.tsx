/**
 * Lays the alert channel fields out in a real browser: the chosen channel's title keeps its
 * distance from the first field under it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import { mountStory } from "~/app/test/mount-story";
import channels from "~/resources/components/alert-channel-fields.stories";

/** What takes a server: the request, the form's validation and the signing of webhooks. */
vi.mock("remix/middleware/async-context", () => ({ getContext: vi.fn() }));
vi.mock("~/app/http/validators/alert", () => ({
	MAX_ROUTING_KEY_LENGTH: 255,
	WEBHOOK_SIGNATURE_SCHEMES: ["standard-webhooks", "legacy"],
}));
vi.mock("~/app/services/uptime-webhook", () => ({ standardWebhooksSecret: vi.fn() }));

test("keeps a channel's title apart from its first field", () => {
	let host = mountStory(channels.email(), 640);
	let fieldset = host.querySelector('[data-channel="email"]')!;
	let title = fieldset.querySelector("legend")!.getBoundingClientRect();
	let label = fieldset.querySelector("label")!.getBoundingClientRect();

	expect(label.top - title.bottom).toBeGreaterThanOrEqual(12);
});
