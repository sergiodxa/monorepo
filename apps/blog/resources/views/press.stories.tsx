/**
 * The press kit in each of its languages, and every state of the invitation form at its foot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage, STORY_HONEYPOT } from "~/app/test/stories";
import { INVITATION, pressKit } from "~/app/test/story-author";
import { PressView } from "~/resources/views/press";

const KIT = pressKit("en");

/** The page of a form that was sent and came back. */
function returned(state: PressView.State) {
	return renderPage(PressView, {
		kit: KIT,
		state,
		values: INVITATION,
		issues: [],
		honeypot: STORY_HONEYPOT,
	});
}

export default {
	english: () =>
		renderPage(PressView, {
			kit: KIT,
			state: "idle",
			values: {},
			issues: [],
			honeypot: STORY_HONEYPOT,
		}),
	spanish: () =>
		renderPage(PressView, {
			kit: pressKit("es-AR"),
			state: "idle",
			values: {},
			issues: [],
			honeypot: STORY_HONEYPOT,
		}),
	invalid: () =>
		renderPage(PressView, {
			kit: KIT,
			state: "invalid",
			values: { name: "Ada Lovelace", email: "ada@" },
			issues: (["email", "kind", "event", "message"] as const).map((field) => ({
				path: [field],
				message: KIT.contact.errors[field],
			})),
			honeypot: STORY_HONEYPOT,
		}),
	rateLimited: () => returned("rate-limited"),
	failed: () => returned("failed"),
	resubmit: () => returned("resubmit"),
	sent: () => renderPage(PressView, { kit: KIT, state: "sent", values: {}, issues: [] }),
} satisfies Stories;
