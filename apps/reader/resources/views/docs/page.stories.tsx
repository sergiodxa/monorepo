/**
 * Stories of guides as a reader opens them: one for every plan, one with a table and a drawing, one
 * that needs a plan, and one in Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_GUIDE, STORY_GUIDE_ES, StoryGuide } from "~/app/test/story-help";
import Agents, { TOC as AGENTS_TOC } from "~/resources/docs/pages/en/agents";
import GettingStarted, {
	TOC as GETTING_STARTED_TOC,
} from "~/resources/docs/pages/en/getting-started";
import KeyboardShortcuts, {
	TOC as KEYBOARD_SHORTCUTS_TOC,
} from "~/resources/docs/pages/en/keyboard-shortcuts";
import Plans, { TOC as PLANS_TOC } from "~/resources/docs/pages/en/plans";
import FeedsEs, { TOC as FEEDS_TOC_ES } from "~/resources/docs/pages/es/feeds";

export default {
	firstGuide: () => (
		<StoryGuide slug="getting-started" toc={GETTING_STARTED_TOC}>
			<GettingStarted {...STORY_GUIDE} />
		</StoryGuide>
	),
	keys: () => (
		<StoryGuide slug="keyboard-shortcuts" toc={KEYBOARD_SHORTCUTS_TOC} sent>
			<KeyboardShortcuts {...STORY_GUIDE} />
		</StoryGuide>
	),
	plans: () => (
		<StoryGuide slug="plans" toc={PLANS_TOC}>
			<Plans {...STORY_GUIDE} />
		</StoryGuide>
	),
	forAPlan: () => (
		<StoryGuide slug="agents" toc={AGENTS_TOC}>
			<Agents {...STORY_GUIDE} />
		</StoryGuide>
	),
	inSpanish: () => (
		<StoryGuide slug="feeds" toc={FEEDS_TOC_ES} spanish>
			<FeedsEs {...STORY_GUIDE_ES} />
		</StoryGuide>
	),
} satisfies Stories;
