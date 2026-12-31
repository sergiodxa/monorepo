/**
 * Stories of the first band of a feature's page: each feature beside its own scene, for a reader
 * who is signed in, and in Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES, STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import Hero from "~/resources/views/feature/hero";

export default {
	freshness: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="freshness" isSignedIn={false} />
		</StoryBand>
	),
	filters: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="filters" isSignedIn={false} />
		</StoryBand>
	),
	articles: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="articles" isSignedIn={false} />
		</StoryBand>
	),
	search: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="search" isSignedIn={false} />
		</StoryBand>
	),
	notifications: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="notifications" isSignedIn={false} />
		</StoryBand>
	),
	organize: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="organize" isSignedIn={false} />
		</StoryBand>
	),
	yourData: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="your-data" isSignedIn={false} />
		</StoryBand>
	),
	agents: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="agents" isSignedIn={false} />
		</StoryBand>
	),
	signedIn: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} slug="filters" isSignedIn />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Hero t={STORY_T_ES} intl={STORY_INTL_ES} slug="notifications" isSignedIn={false} />
		</StoryBand>
	),
} satisfies Stories;
