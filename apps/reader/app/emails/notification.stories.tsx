/**
 * Stories of the email a scheduled check sends, with the way out of it and without.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import notification from "~/app/emails/notification";
import { STORY_INTL, STORY_INTL_ES, STORY_LOCALE, STORY_LOCALE_ES } from "~/app/test/stories";

const Notification = notification.body;

/** Where the email's button leads, and its signed way out. */
const LINKS = {
	url: "https://reader.example.com/reading",
	unsubscribeUrl: "https://reader.example.com/notifications/unsubscribe/story",
};

export default {
	severalFeeds: () => (
		<Notification
			{...LINKS}
			locale={STORY_LOCALE}
			t={STORY_INTL.t}
			posts={12}
			feeds={5}
			titles={["Harbor Daily", "City Desk", "Field Notes"]}
		/>
	),
	onePost: () => (
		<Notification
			{...LINKS}
			unsubscribeUrl={null}
			locale={STORY_LOCALE}
			t={STORY_INTL.t}
			posts={1}
			feeds={1}
			titles={["Field Notes"]}
		/>
	),
	inSpanish: () => (
		<Notification
			{...LINKS}
			locale={STORY_LOCALE_ES}
			t={STORY_INTL_ES.t}
			posts={12}
			feeds={5}
			titles={["Harbor Daily", "City Desk", "Field Notes"]}
		/>
	),
} satisfies Stories;
