/**
 * The email form: with the promise under it, bare with a longer button and a label of its own, and
 * with a one-line refusal, a two-line one, and an address it asks about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { INVALID_EMAIL_MESSAGE } from "~/app/http/validators/subscribe";
import { STORY_BLOCKED, STORY_LINKS, STORY_TYPO } from "~/app/test/stories";
import EmailForm from "~/resources/views/site/email-form";

/** The homepage's sign-up. */
const FORM = {
	action: STORY_LINKS.subscribe,
	submitLabel: "Subscribe",
	note: "No spam. Unsubscribe anytime.",
};

export default {
	usual: () => <EmailForm {...FORM} />,
	longButton: () => (
		<EmailForm
			action={STORY_LINKS.upgrade}
			label="Email you bought it with"
			submitLabel="Get my upgrade link"
		/>
	),
	invalidEmail: () => <EmailForm {...FORM} error={INVALID_EMAIL_MESSAGE} />,
	blocked: () => <EmailForm {...FORM} error={STORY_BLOCKED} />,
	mistypedProvider: () => <EmailForm {...FORM} {...STORY_TYPO} />,
} satisfies Stories;
