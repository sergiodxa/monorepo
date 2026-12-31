/**
 * Stories of the posts a reader kept: labelled, without labels to use, empty and with a label
 * that was refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import type { SavedPosts as SavedPostsView } from "~/resources/views/reading/saved";

import {
	STORY_INTL,
	STORY_MIDDLE,
	STORY_PLACEMENT,
	STORY_SIDEBAR,
	STORY_TAGGING,
	StoryApp,
	StoryPress,
	storyEntries,
} from "~/app/test/stories";
import { STORY_ITEMS } from "~/app/test/story-library";
import SavedPosts from "~/resources/views/reading/saved";
import routes from "~/routes/web";

export const frames = STORY_SIDEBAR;

/** The posts the reader kept. */
const KEPT = STORY_ITEMS.filter((item) => item.savedAt !== null);

namespace Saved {
	export interface Props extends Partial<SavedPostsView.Props> {
		/** The control pressed once the page is up. */
		press?: string;
	}
}

/** The kept posts' whole page, as its controller assembles it. */
function Saved(handle: Handle<Saved.Props>) {
	return () => {
		let { press, ...page } = handle.props;
		let posts = (
			<SavedPosts
				intl={STORY_INTL}
				entries={storyEntries(KEPT, { tagging: true })}
				placement={STORY_PLACEMENT}
				tagging={STORY_TAGGING}
				refused={null}
				isStale={false}
				{...page}
			/>
		);
		return (
			<StoryApp heading={STORY_INTL.t("saved.heading")} path={routes.saved.href()}>
				{press ? <StoryPress selector={press}>{posts}</StoryPress> : posts}
			</StoryApp>
		);
	};
}

export default {
	saved: () => <Saved />,
	addLabel: () => <Saved press="[popovertarget]" />,
	withoutLabels: () => <Saved entries={storyEntries(KEPT)} tagging={null} />,
	middlePage: () => <Saved placement={STORY_MIDDLE} />,
	empty: () => <Saved entries={[]} />,
	labelsAreFull: () => <Saved refused={STORY_INTL.t("tags.full")} />,
	staleLink: () => <Saved isStale />,
} satisfies Stories;
