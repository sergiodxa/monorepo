/**
 * The press kit in each of its languages, and every state of the invitation form at its foot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { PageLocale } from "~/app/services/page-locale";

import { pressKitFor } from "~/app/services/press-kit";
import { renderPage, STORY_HONEYPOT, STORY_PICTURE } from "~/app/test/stories";
import { PressView } from "~/resources/views/press";

/** The kit in one language, with an avatar that needs no request. */
function kitFor(locale: PageLocale) {
	let kit = pressKitFor(locale);
	let photos = kit.photos.map((photo) =>
		photo.src.startsWith("/.well-known/") ? { ...photo, src: STORY_PICTURE } : photo,
	);
	return { ...kit, photos };
}

const KIT = kitFor("en");

/** An invitation as an organizer filled it in. */
const VALUES: PressView.Values = {
	name: "Ada Lovelace",
	email: "ada@example.com",
	kind: "conference",
	event: "Example Conf, Montevideo",
	message: "We would love a talk about building without a framework, 25 minutes, in Spanish.",
};

/** The page of a form that was sent and came back. */
function returned(state: PressView.State) {
	return renderPage(PressView, {
		kit: KIT,
		state,
		values: VALUES,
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
			kit: kitFor("es-AR"),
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
