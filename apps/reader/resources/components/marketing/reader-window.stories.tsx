/**
 * Stories of the drawing of the app the public pages show: its queue, a post and a feed's page,
 * each inside the window it sits in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { maxIs, p } from "@sdxc/u/size";

import { STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import {
	ArticleView,
	FeedView,
	QueueView,
	ReaderWindow,
} from "~/resources/components/marketing/reader-window";

/** The window over one of its pages, at the width a page's band gives it. */
function Window(
	handle: Handle<{ active: "reading" | "feed"; spanish?: boolean; children: RemixNode }>,
) {
	return () => {
		let { active, children, spanish = false } = handle.props;
		return (
			<StoryBand spanish={spanish}>
				<div mix={[p(6), maxIs("60rem")]}>
					<ReaderWindow
						label="The app"
						title="Reader"
						path="/reading"
						t={spanish ? STORY_T_ES : STORY_T}
						active={active}
					>
						{children}
					</ReaderWindow>
				</div>
			</StoryBand>
		);
	};
}

export default {
	queue: () => (
		<Window active="reading">
			<QueueView t={STORY_T} />
		</Window>
	),
	queueWithPostsOnTheWay: () => (
		<Window active="reading">
			<QueueView t={STORY_T} waiting={3} />
		</Window>
	),
	article: () => (
		<Window active="reading">
			<ArticleView t={STORY_T} />
		</Window>
	),
	feed: () => (
		<Window active="feed">
			<FeedView t={STORY_T} />
		</Window>
	),
	inSpanish: () => (
		<Window active="reading" spanish>
			<QueueView t={STORY_T_ES} waiting={3} />
		</Window>
	),
} satisfies Stories;
