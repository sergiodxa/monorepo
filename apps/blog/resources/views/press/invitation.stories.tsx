/**
 * The invitation form at the foot of the press kit, in each language and in every state it can
 * come back in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_HONEYPOT } from "~/app/test/stories";
import { INVITATION, pressKit } from "~/app/test/story-author";
import { Invitation } from "~/resources/views/press/invitation";

const ENGLISH = pressKit("en");

const SPANISH = pressKit("es-AR");

/** The form that was sent and came back in `state`, with what the organizer wrote. */
function returned(state: Invitation.State) {
	return (
		<Invitation
			kit={ENGLISH}
			state={state}
			values={INVITATION}
			issues={[]}
			honeypot={STORY_HONEYPOT}
		/>
	);
}

export default {
	english: () => (
		<Invitation kit={ENGLISH} state="idle" values={{}} issues={[]} honeypot={STORY_HONEYPOT} />
	),
	spanish: () => (
		<Invitation kit={SPANISH} state="idle" values={{}} issues={[]} honeypot={STORY_HONEYPOT} />
	),
	invalid: () => (
		<Invitation
			kit={ENGLISH}
			state="invalid"
			values={{ name: "Ada Lovelace", email: "ada@" }}
			issues={(["email", "kind", "event", "message"] as const).map((field) => ({
				path: [field],
				message: ENGLISH.contact.errors[field],
			}))}
			honeypot={STORY_HONEYPOT}
		/>
	),
	rateLimited: () => returned("rate-limited"),
	failed: () => returned("failed"),
	resubmit: () => returned("resubmit"),
	sent: () => <Invitation kit={ENGLISH} state="sent" values={{}} issues={[]} />,
} satisfies Stories;
