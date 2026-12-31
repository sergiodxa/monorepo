/**
 * Stories of the reading settings: the button in a chapter's bar, and its menu open with every
 * choice at its default.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { RemixNode } from "remix/component";

import { STORY_ASSETS } from "~/app/test/stories";
import { ReaderSettings } from "~/resources/components/stories/reader-settings";
import { StoryShell } from "~/resources/views/stories/parts";

/** The settings in the bar that a chapter keeps at the bottom of the screen. */
function inBar(after: RemixNode = null): RemixNode {
	return (
		<StoryShell assets={STORY_ASSETS} title="Settings" description="Settings">
			<div class="chapter-page">
				<div class="chapter-bar">
					<div>
						<span class="where">Chapter 2</span>
						<ReaderSettings />
					</div>
				</div>
			</div>
			{after}
		</StoryShell>
	);
}

export default {
	closed: () => inBar(),
	open: () =>
		inBar(<button hidden type="button" popovertarget="reader-settings" data-story-press="" />),
} satisfies Stories;
