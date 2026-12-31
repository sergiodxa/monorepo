/**
 * The free chapter's gate: the form as it opens, and an address refused for being malformed, on a
 * throwaway inbox, or on a provider that looks mistyped.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { DISPOSABLE_EMAIL_MESSAGE, INVALID_EMAIL_MESSAGE } from "~/app/http/validators/subscribe";
import { STORY_COPY, STORY_LINKS, STORY_TYPO, StoryBookPage } from "~/app/test/stories";
import SampleOffer from "~/resources/views/book/sample-offer";

/** The page as it opens. */
const PAGE = { copy: STORY_COPY, action: STORY_LINKS.sample };

export default {
	usual: () => (
		<StoryBookPage>
			<SampleOffer {...PAGE} />
		</StoryBookPage>
	),
	invalidEmail: () => (
		<StoryBookPage>
			<SampleOffer {...PAGE} error={INVALID_EMAIL_MESSAGE} />
		</StoryBookPage>
	),
	throwawayInbox: () => (
		<StoryBookPage>
			<SampleOffer {...PAGE} error={DISPOSABLE_EMAIL_MESSAGE} />
		</StoryBookPage>
	),
	mistypedProvider: () => (
		<StoryBookPage>
			<SampleOffer {...PAGE} {...STORY_TYPO} />
		</StoryBookPage>
	),
} satisfies Stories;
