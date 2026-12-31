/**
 * Stories of the reading queue, inside the app's shell: with every mark a row can carry, empty,
 * searched, refused and reporting what an action did.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import type { QueueView } from "~/app/http/controllers/queue-view";
import type { ReadingQueue as ReadingQueueView } from "~/resources/views/reading/queue";

import {
	STORY_INTL,
	STORY_LOCALE,
	STORY_MIDDLE,
	STORY_PLACEMENT,
	STORY_SIDEBAR,
	StoryApp,
	storyEntries,
} from "~/app/test/stories";
import { minutesAgo } from "~/app/test/story-clock";
import { STORY_ITEMS, storyItem } from "~/app/test/story-library";
import ReadingQueue, {
	FollowFeedForm,
	QueueActions,
	queueHeading,
	queueTabs,
	unfollowToast,
} from "~/resources/views/reading/queue";

export const frames = STORY_SIDEBAR;

/** The queue as it opens, narrowed by nothing. */
const EVERYTHING: QueueView = { readState: "all", query: "", feedId: null };

namespace Queue {
	export interface Props extends Partial<Omit<ReadingQueueView.Props, "view">> {
		view?: QueueView;
		/** The address typed in the follow form, for one the app refused. */
		typed?: string;
		keptId?: string | null;
		/** Whether whoever is here may only look, as on a support visit. */
		looking?: boolean;
		/** Whether the prompt before marking everything read is open. */
		isMarking?: boolean;
		/** Whether the page arrived from unfollowing a feed. */
		unfollowed?: boolean;
	}
}

/** The queue's whole page, as its controller assembles it. */
function Queue(handle: Handle<Queue.Props>) {
	return () => {
		let {
			isMarking = false,
			keptId = null,
			looking = false,
			typed = "",
			unfollowed = false,
			view = EVERYTHING,
			...queue
		} = handle.props;
		let rows = queue.entries ?? storyEntries();
		let entries = looking ? rows.map((entry) => ({ ...entry, isFixed: true })) : rows;
		return (
			<StoryApp
				heading={queueHeading(STORY_INTL, view)}
				tabs={queueTabs(STORY_INTL, view)}
				tabsLabel={STORY_INTL.t("reading.filter.label")}
				searchQuery={view.query}
				open={isMarking ? { id: "mark-all-read", command: "show-modal" } : undefined}
				toasts={
					unfollowed
						? unfollowToast(STORY_INTL, "City Desk", "https://citydesk.example.com/rss")
						: undefined
				}
				actions={
					<QueueActions
						intl={STORY_INTL}
						view={view}
						hasPosts={entries.length > 0}
						changesFeeds={!looking}
						changesPosts={!looking}
						isRefused={queue.isRefused ?? false}
						keptId={keptId}
					/>
				}
				primaryAction={
					looking ? undefined : (
						<FollowFeedForm
							intl={STORY_INTL}
							view={view}
							submission={{ error: queue.error ?? null, value: typed }}
						/>
					)
				}
			>
				<ReadingQueue
					intl={STORY_INTL}
					locale={STORY_LOCALE}
					view={view}
					placement={STORY_PLACEMENT}
					saving
					changesPosts={!looking}
					hasFeeds
					isRefused={false}
					isStale={false}
					error={null}
					notes={[]}
					pinned={[]}
					span={null}
					{...queue}
					entries={entries}
				/>
			</StoryApp>
		);
	};
}

export default {
	queue: () => <Queue />,
	pinnedFeeds: () => (
		<Queue
			pinned={[
				{
					feed: {
						id: "feed_field",
						title: "Field Notes",
						siteUrl: "https://fieldnotes.example.com/",
						keepLinkParameters: false,
					},
					items: STORY_ITEMS.filter((item) => item.feedId === "feed_field"),
				},
			]}
		/>
	),
	middlePage: () => <Queue placement={STORY_MIDDLE} />,
	notices: () => (
		<Queue
			notes={[{ message: STORY_INTL.t("reading.waiting", { count: 12 }), color: "neutral" }]}
		/>
	),
	unfollowed: () => <Queue unfollowed />,
	followRefused: () => (
		<Queue typed="harbordaily" error={STORY_INTL.t("feeds.follow.error.invalidUrl")} />
	),
	staleLink: () => <Queue isStale />,
	markAllRead: () => <Queue isMarking />,
	nothingFollowed: () => <Queue entries={[]} hasFeeds={false} />,
	allRead: () => <Queue entries={[]} view={{ readState: "unread", query: "", feedId: null }} />,
	supportVisit: () => <Queue looking />,
	search: () => (
		<Queue
			view={{ readState: "all", query: "night ferry", feedId: null }}
			entries={storyEntries([storyItem()])}
			placement={{ ...STORY_PLACEMENT, cursors: { next: "?cursor=older", prev: null } }}
			span={{ reachedAt: minutesAgo(90 * 24 * 60), windowDays: null, stoppedAt: "step" }}
		/>
	),
	searchKept: () => (
		<Queue
			view={{ readState: "all", query: "night ferry", feedId: null }}
			entries={storyEntries([storyItem()])}
			keptId="search_ferry"
			span={{ reachedAt: minutesAgo(7 * 24 * 60), windowDays: 7, stoppedAt: "window" }}
		/>
	),
	searchWithoutMatches: () => (
		<Queue
			view={{ readState: "all", query: "submarine", feedId: null }}
			entries={[]}
			span={{ reachedAt: minutesAgo(400 * 24 * 60), windowDays: null, stoppedAt: "archive" }}
		/>
	),
	searchRefused: () => (
		<Queue view={{ readState: "all", query: '"', feedId: null }} entries={[]} isRefused />
	),
} satisfies Stories;
