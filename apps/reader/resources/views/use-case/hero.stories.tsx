/**
 * Stories of the first band of the page for each way of reading, and for a reader signed in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES, STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import Hero from "~/resources/views/use-case/hero";

export default {
	news: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="news" isSignedIn={false} />
		</StoryBand>
	),
	developers: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="developers" isSignedIn={false} />
		</StoryBand>
	),
	research: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="research" isSignedIn={false} />
		</StoryBand>
	),
	podcasts: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="podcasts" isSignedIn={false} />
		</StoryBand>
	),
	signedIn: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="news" isSignedIn />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Hero t={STORY_T_ES} intl={STORY_INTL_ES} slug="developers" isSignedIn={false} />
		</StoryBand>
	),
} satisfies Stories;
