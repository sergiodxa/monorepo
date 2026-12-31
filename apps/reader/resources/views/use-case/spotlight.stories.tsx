/**
 * Stories of the one feature each way of reading leans on, beside its scene.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import Spotlight from "~/resources/views/use-case/spotlight";

export default {
	news: () => (
		<StoryBand>
			<Spotlight t={STORY_T} slug="news" />
		</StoryBand>
	),
	developers: () => (
		<StoryBand>
			<Spotlight t={STORY_T} slug="developers" />
		</StoryBand>
	),
	research: () => (
		<StoryBand>
			<Spotlight t={STORY_T} slug="research" />
		</StoryBand>
	),
	podcasts: () => (
		<StoryBand>
			<Spotlight t={STORY_T} slug="podcasts" />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Spotlight t={STORY_T_ES} slug="podcasts" />
		</StoryBand>
	),
} satisfies Stories;
