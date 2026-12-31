/**
 * Stories of what the app does for each way of reading.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import Capabilities from "~/resources/views/use-case/capabilities";

export default {
	news: () => (
		<StoryBand>
			<Capabilities t={STORY_T} slug="news" />
		</StoryBand>
	),
	developers: () => (
		<StoryBand>
			<Capabilities t={STORY_T} slug="developers" />
		</StoryBand>
	),
	research: () => (
		<StoryBand>
			<Capabilities t={STORY_T} slug="research" />
		</StoryBand>
	),
	podcasts: () => (
		<StoryBand>
			<Capabilities t={STORY_T} slug="podcasts" />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Capabilities t={STORY_T_ES} slug="research" />
		</StoryBand>
	),
} satisfies Stories;
