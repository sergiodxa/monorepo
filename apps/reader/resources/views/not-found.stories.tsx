/**
 * Stories of the answer to an address that holds no page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES, STORY_LOCALE_ES, StoryPage } from "~/app/test/stories";
import PageNotFound from "~/resources/views/not-found";

export default {
	notFound: () => (
		<StoryPage>
			<PageNotFound intl={STORY_INTL} />
		</StoryPage>
	),
	inSpanish: () => (
		<StoryPage locale={STORY_LOCALE_ES}>
			<PageNotFound intl={STORY_INTL_ES} />
		</StoryPage>
	),
} satisfies Stories;
