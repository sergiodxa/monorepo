/**
 * Stories of the page an email's way out opens: asking, done, and with a link nobody signed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES, STORY_LOCALE_ES, StoryPage } from "~/app/test/stories";
import Unsubscribe from "~/resources/views/unsubscribe";

export default {
	asking: () => (
		<StoryPage>
			<Unsubscribe intl={STORY_INTL} state="ask" token="story" />
		</StoryPage>
	),
	done: () => (
		<StoryPage>
			<Unsubscribe intl={STORY_INTL} state="done" />
		</StoryPage>
	),
	invalidLink: () => (
		<StoryPage>
			<Unsubscribe intl={STORY_INTL} state="invalid" />
		</StoryPage>
	),
	inSpanish: () => (
		<StoryPage locale={STORY_LOCALE_ES}>
			<Unsubscribe intl={STORY_INTL_ES} state="ask" token="story" />
		</StoryPage>
	),
} satisfies Stories;
