/**
 * Stories of one label's page: with posts, empty, reporting what an action did and unknown,
 * with the menus and the prompt that change it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import type { UserStore } from "~/app/models/user-store";
import type { TagPage as TagPageView } from "~/resources/views/reading/tag";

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
import TagPage, { TagActions, TagNotFound } from "~/resources/views/reading/tag";
import routes from "~/routes/web";

export const frames = STORY_SIDEBAR;

/** The label most stories open. */
const TAG: UserStore.Tag = { id: "tag_walks", name: "Walks", slug: "walks" };

/** One named as long as a reader is let write. */
const LONG_TAG: UserStore.Tag = {
	id: "tag_long",
	name: "Everything about tides worth reading twice",
	slug: "everything about tides worth reading twice",
};

namespace Tag {
	export interface Props extends Partial<TagPageView.Props> {
		/** The control pressed once the page is up. */
		press?: string;
	}
}

/** The label's whole page, as its controller assembles it. */
function Tag(handle: Handle<Tag.Props>) {
	return () => {
		let { press, tag = TAG, changes = true, ...page } = handle.props;
		let actions = changes && <TagActions intl={STORY_INTL} tag={tag} />;
		return (
			<StoryApp
				heading={tag.name}
				path={routes.tag.href({ tag: tag.id })}
				actions={press ? <StoryPress selector={press}>{actions}</StoryPress> : actions}
			>
				<TagPage
					intl={STORY_INTL}
					count={64}
					entries={storyEntries(
						STORY_ITEMS.filter((item) => item.savedAt !== null),
						{ tagging: true },
					)}
					placement={STORY_PLACEMENT}
					saving
					tagging={STORY_TAGGING}
					note={null}
					isStale={false}
					{...page}
					tag={tag}
					changes={changes}
				/>
			</StoryApp>
		);
	};
}

export default {
	tag: () => <Tag />,
	middlePage: () => <Tag placement={STORY_MIDDLE} />,
	empty: () => <Tag entries={[]} />,
	longName: () => <Tag tag={LONG_TAG} />,
	renamed: () => <Tag note={{ message: STORY_INTL.t("tags.renamed"), color: "success" }} />,
	nameTaken: () => <Tag note={{ message: STORY_INTL.t("tags.duplicate"), color: "warning" }} />,
	staleLink: () => <Tag isStale />,
	rename: () => <Tag press={`[commandfor="rename-tag-${TAG.id}"]`} />,
	remove: () => <Tag press={`[commandfor="delete-tag-${TAG.id}"]`} />,
	supportVisit: () => <Tag changes={false} />,
	notFound: () => (
		<StoryApp heading={STORY_INTL.t("tags.notFound.title")}>
			<TagNotFound intl={STORY_INTL} />
		</StoryApp>
	),
} satisfies Stories;
