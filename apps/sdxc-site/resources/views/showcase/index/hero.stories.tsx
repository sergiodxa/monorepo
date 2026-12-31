/**
 * The showcase's hero with its numbers, with landings and closed source among them, and with a
 * filter chosen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_SHOWCASE_COUNTS } from "~/app/test/showcase-stories";
import { StoryBlock } from "~/app/test/stories";
import ShowcaseHero from "~/resources/views/showcase/index/hero";

export default {
	usual: () => (
		<StoryBlock>
			<ShowcaseHero filter="all" counts={STORY_SHOWCASE_COUNTS} apps={6} live={6} landings={0} />
		</StoryBlock>
	),
	filteredWithLandings: () => (
		<StoryBlock>
			<ShowcaseHero filter="docs" counts={STORY_SHOWCASE_COUNTS} apps={7} live={5} landings={3} />
		</StoryBlock>
	),
} satisfies Stories;
