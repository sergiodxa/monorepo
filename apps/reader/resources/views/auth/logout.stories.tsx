/**
 * Stories of the page that signs a reader out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES, STORY_LOCALE_ES, StoryPage } from "~/app/test/stories";
import Logout from "~/resources/views/auth/logout";

export default {
	logout: () => (
		<StoryPage>
			<Logout intl={STORY_INTL} />
		</StoryPage>
	),
	inSpanish: () => (
		<StoryPage locale={STORY_LOCALE_ES}>
			<Logout intl={STORY_INTL_ES} />
		</StoryPage>
	),
} satisfies Stories;
