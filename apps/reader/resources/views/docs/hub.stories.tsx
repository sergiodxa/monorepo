/**
 * Stories of the page the help opens on, which routes a reader to the guide they need.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES } from "~/app/test/stories";
import { StoryHelp } from "~/app/test/story-help";
import HelpHub from "~/resources/views/docs/hub";

export default {
	hub: () => (
		<StoryHelp>
			<HelpHub t={STORY_T} />
		</StoryHelp>
	),
	inSpanish: () => (
		<StoryHelp spanish>
			<HelpHub t={STORY_T_ES} />
		</StoryHelp>
	),
} satisfies Stories;
