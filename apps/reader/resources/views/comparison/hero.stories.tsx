/**
 * Stories of the first band of the page comparing the app with each other reader.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES, STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import Hero from "~/resources/views/comparison/hero";

export default {
	feedly: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="feedly" isSignedIn={false} />
		</StoryBand>
	),
	inoreader: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="inoreader" isSignedIn={false} />
		</StoryBand>
	),
	feedbin: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="feedbin" isSignedIn={false} />
		</StoryBand>
	),
	newsblur: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="newsblur" isSignedIn={false} />
		</StoryBand>
	),
	signedIn: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="feedly" isSignedIn />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Hero t={STORY_T_ES} intl={STORY_INTL_ES} slug="inoreader" isSignedIn={false} />
		</StoryBand>
	),
} satisfies Stories;
