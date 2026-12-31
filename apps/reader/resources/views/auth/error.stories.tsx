/**
 * Stories of a sign-in that did not finish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES, STORY_LOCALE_ES, StoryPage } from "~/app/test/stories";
import SignInError from "~/resources/views/auth/error";

export default {
	failed: () => (
		<StoryPage>
			<SignInError intl={STORY_INTL} message={STORY_INTL.t("auth.error.generic")} />
		</StoryPage>
	),
	inSpanish: () => (
		<StoryPage locale={STORY_LOCALE_ES}>
			<SignInError intl={STORY_INTL_ES} message={STORY_INTL_ES.t("auth.error.generic")} />
		</StoryPage>
	),
} satisfies Stories;
