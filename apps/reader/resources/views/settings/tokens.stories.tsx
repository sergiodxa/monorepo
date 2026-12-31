/**
 * Stories of the section holding the tokens agents connect with: one in each state, none yet, on a
 * plan that offers none, and after one was refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import type { TokensSection as TokensSectionView } from "~/resources/views/settings/tokens";

import { STORY_INTL, STORY_LOCALE } from "~/app/test/stories";
import { STORY_NOW } from "~/app/test/story-clock";
import { STORY_ENDPOINT, STORY_TOKENS } from "~/app/test/story-settings";
import TokensSection from "~/resources/views/settings/tokens";

/** The section with whatever the story changes about it. */
function Tokens(handle: Handle<Partial<TokensSectionView.Props>>) {
	return () => (
		<TokensSection
			intl={STORY_INTL}
			locale={STORY_LOCALE}
			now={STORY_NOW}
			tokens={STORY_TOKENS}
			entitled
			endpoint={STORY_ENDPOINT}
			note={null}
			{...handle.props}
		/>
	);
}

export default {
	everyState: () => <Tokens />,
	none: () => <Tokens tokens={[]} />,
	notOnThePlan: () => <Tokens tokens={[]} entitled={false} />,
	refused: () => <Tokens note={{ message: "A token needs a name.", color: "danger" }} />,
} satisfies Stories;
