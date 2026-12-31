/**
 * The contact page in each of its states: empty, sent back with what to correct, held back as too
 * old, refused by the mail service, and sent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock } from "~/app/test/stories";
import ContactView, { FIELD_MESSAGES } from "~/resources/views/docs/contact";

const EMPTY = { name: "", email: "", message: "", page: "" };

const WRITTEN = {
	name: "Ada Lovelace",
	email: "ada@example.com",
	message:
		"The guide on session cookies rotates the secret, but I could not tell whether the old one has to stay listed until every session has expired. Does it?",
	page: "/docs/identity-and-security/session-cookies",
};

export default {
	empty: () => (
		<StoryBlock column>
			<ContactView contact={{ values: EMPTY, errors: {}, state: "form" }} />
		</StoryBlock>
	),
	refused: () => (
		<StoryBlock column>
			<ContactView contact={{ values: EMPTY, errors: FIELD_MESSAGES, state: "form" }} />
		</StoryBlock>
	),
	expired: () => (
		<StoryBlock column>
			<ContactView contact={{ values: WRITTEN, errors: {}, state: "expired" }} />
		</StoryBlock>
	),
	failed: () => (
		<StoryBlock column>
			<ContactView contact={{ values: WRITTEN, errors: {}, state: "failed" }} />
		</StoryBlock>
	),
	sent: () => (
		<StoryBlock column>
			<ContactView
				contact={{ values: { ...EMPTY, page: WRITTEN.page }, errors: {}, state: "sent" }}
			/>
		</StoryBlock>
	),
} satisfies Stories;
