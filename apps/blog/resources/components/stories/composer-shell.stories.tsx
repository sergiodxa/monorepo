/**
 * Stories of the box that stands in for the comment form: as a link where no script runs, as a
 * button, and busy while the form is on its way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { RemixNode } from "remix/component";

import { STORY_ASSETS } from "~/app/test/stories";
import { ComposerShell } from "~/resources/components/stories/composer-shell";
import { StoryShell } from "~/resources/views/stories/parts";

/** The box where a thread shows it. */
function inThread(shell: RemixNode): RemixNode {
	return (
		<StoryShell assets={STORY_ASSETS} title="Comments" description="Comments">
			<main class="comment-page">
				<div class="comment-composer">{shell}</div>
			</main>
		</StoryShell>
	);
}

export default {
	link: () => inThread(<ComposerShell href="#comments" busy={false} />),
	button: () => inThread(<ComposerShell href={null} busy={false} />),
	busy: () => inThread(<ComposerShell href={null} busy />),
} satisfies Stories;
