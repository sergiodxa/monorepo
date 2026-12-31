/**
 * The homepage: the sign-up as it opens, and each way an address is refused: malformed, on a provider
 * that looks mistyped, and blocked by the newsletter, the longest message of all.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { INVALID_EMAIL_MESSAGE } from "~/app/http/validators/subscribe";
import {
	STORY_BLOCKED,
	STORY_BOOK,
	STORY_COPY,
	STORY_LINKS,
	STORY_TYPO,
	StoryDocument,
} from "~/app/test/stories";
import HomeView from "~/resources/views/home";

/** The page as it opens. */
const PAGE = {
	title: STORY_BOOK.title,
	copy: STORY_COPY,
	subscribeAction: STORY_LINKS.subscribe,
};

export default {
	usual: () => (
		<StoryDocument>
			<HomeView {...PAGE} />
		</StoryDocument>
	),
	invalidEmail: () => (
		<StoryDocument>
			<HomeView {...PAGE} error={INVALID_EMAIL_MESSAGE} />
		</StoryDocument>
	),
	mistypedProvider: () => (
		<StoryDocument>
			<HomeView {...PAGE} {...STORY_TYPO} />
		</StoryDocument>
	),
	blocked: () => (
		<StoryDocument>
			<HomeView {...PAGE} error={STORY_BLOCKED} />
		</StoryDocument>
	),
} satisfies Stories;
