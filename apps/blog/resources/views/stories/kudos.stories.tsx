/**
 * Stories of a chapter's kudos: none yet, many, the reader's own among them, and a network that
 * gave too many.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { RemixNode } from "remix/component";

import { STORY_ASSETS } from "~/app/test/stories";
import { ChapterKudosView } from "~/resources/views/stories/kudos";
import { StoryShell } from "~/resources/views/stories/parts";

/** The fragment in the section the chapter's page frames it into. */
function kudos(model: Partial<ChapterKudosView.Model>): RemixNode {
	return (
		<StoryShell assets={STORY_ASSETS} title="Kudos" description="Kudos">
			<main class="chapter">
				<section class="chapter-kudos" aria-label="Kudos">
					{ChapterKudosView()({
						model: { action: "/kudos", count: 0, given: 0, limited: false, ...model },
					})}
				</section>
			</main>
		</StoryShell>
	);
}

export default {
	none: () => kudos({}),
	many: () => kudos({ count: 12_480 }),
	given: () => kudos({ count: 129, given: 1 }),
	limited: () => kudos({ count: 128, limited: true }),
} satisfies Stories;
