/**
 * Stories of the vote under each guide, before it is cast, with room for a note, and thanked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES, StoryPress } from "~/app/test/stories";
import { docHref } from "~/resources/docs/registry";
import HelpFeedback from "~/resources/views/docs/feedback";

export default {
	question: () => <HelpFeedback t={STORY_T} path={docHref("search")} sent={false} />,
	withANote: () => (
		<StoryPress selector='input[value="no"]'>
			<HelpFeedback t={STORY_T} path={docHref("search")} sent={false} />
		</StoryPress>
	),
	thanked: () => <HelpFeedback t={STORY_T} path={docHref("search")} sent />,
	inSpanish: () => (
		<StoryPress selector='input[value="yes"]'>
			<HelpFeedback t={STORY_T_ES} path={docHref("search")} sent={false} />
		</StoryPress>
	),
} satisfies Stories;
