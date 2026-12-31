/**
 * Stories of one feed's page: healthy, busy, failing, empty and unknown, with the menus that
 * change how it is kept and the prompt before letting it go.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import type { UserStore } from "~/app/models/user-store";
import type { FeedPage as FeedPageView } from "~/resources/views/reading/feed";

import {
	STORY_INTL,
	STORY_MIDDLE,
	STORY_PLACEMENT,
	STORY_SIDEBAR,
	StoryApp,
	StoryPress,
	storyEntries,
} from "~/app/test/stories";
import { STORY_FEEDS, STORY_FOLDERS, STORY_ITEMS, storyFeed } from "~/app/test/story-library";
import FeedPage, { FeedActions, FeedFailure, FeedNotFound } from "~/resources/views/reading/feed";
import routes from "~/routes/web";

export const frames = STORY_SIDEBAR;

/** The feed most stories open. */
const HARBOR = storyFeed();

/** The feed whose name is longer than a phone is wide. */
const ATLAS = storyFeed({ ...STORY_FEEDS.at(-1) });

namespace Feed {
	export interface Props extends Partial<Omit<FeedPageView.Props, "feed">> {
		feed?: UserStore.FeedSummary;
		/** When the feed was last looked at, as its header says it. */
		checked?: string;
		/** What the last looks at the feed kept running into. */
		failure?: string;
		/** Whether whoever is here may only look, as on a support visit. */
		looking?: boolean;
		/** The control pressed once the page is up, after the menu that holds it. */
		press?: string;
	}
}

/** The feed's whole page, as its controller assembles it. */
function Feed(handle: Handle<Feed.Props>) {
	return () => {
		let {
			checked = STORY_INTL.t("feeds.show.checked", { date: "12 minutes ago" }),
			failure,
			feed = HARBOR,
			looking = false,
			press,
			...page
		} = handle.props;
		let actions = (
			<FeedActions
				intl={STORY_INTL}
				feed={feed}
				folders={STORY_FOLDERS}
				changes={!looking}
				changesPosts={!looking}
				leavesFeeds={!looking}
			/>
		);
		return (
			<StoryApp
				heading={feed.title}
				path={routes.feed.href({ feed: feed.id })}
				description={<span>{checked}</span>}
				status={failure && <FeedFailure label={failure} />}
				headingLink={
					feed.siteUrl
						? { href: feed.siteUrl, label: STORY_INTL.t("feeds.show.visitSite") }
						: undefined
				}
				actions={
					press ? (
						<StoryPress selector={`[commandfor="more-${feed.id}"]`}>
							<StoryPress selector={press}>{actions}</StoryPress>
						</StoryPress>
					) : (
						actions
					)
				}
			>
				<FeedPage
					intl={STORY_INTL}
					entries={storyEntries(STORY_ITEMS, { source: "author" })}
					placement={STORY_PLACEMENT}
					saving={!looking}
					leavesFeeds={!looking}
					note={null}
					busyRate={null}
					isStale={false}
					{...page}
					feed={feed}
				/>
			</StoryApp>
		);
	};
}

export default {
	feed: () => <Feed />,
	middlePage: () => <Feed placement={STORY_MIDDLE} />,
	publishesALot: () => <Feed feed={storyFeed({ velocity: "evergreen" })} busyRate={14.2} />,
	failing: () => (
		<Feed
			checked={STORY_INTL.t("feeds.show.checked", { date: "2 hours ago" })}
			failure={STORY_INTL.t("feeds.show.failingBecause", {
				failures: STORY_INTL.t("feeds.show.failing", { count: 6 }),
				reason: STORY_INTL.t("feeds.status.network_error"),
			})}
		/>
	),
	neverChecked: () => (
		<Feed
			feed={storyFeed({ siteUrl: null, description: null })}
			checked={STORY_INTL.t("feeds.show.neverChecked")}
			entries={[]}
		/>
	),
	longName: () => <Feed feed={ATLAS} />,
	markedRead: () => (
		<Feed note={{ message: STORY_INTL.t("timeline.markedRead", { count: 9 }), color: "success" }} />
	),
	pinsAreFull: () => <Feed note={{ message: STORY_INTL.t("feeds.pin.full"), color: "warning" }} />,
	nothingToMark: () => (
		<Feed note={{ message: STORY_INTL.t("timeline.nothingToMark"), color: "neutral" }} />
	),
	staleLink: () => <Feed isStale />,
	menu: () => <Feed press={`#more-${HARBOR.id}`} />,
	velocityMenu: () => <Feed press={`[commandfor="velocity-${HARBOR.id}"]`} />,
	folderMenu: () => <Feed press={`[commandfor="folder-${HARBOR.id}"]`} />,
	unfollow: () => <Feed press={`[commandfor="unfollow-${HARBOR.id}"]`} />,
	unfollowLongName: () => <Feed feed={ATLAS} press={`[commandfor="unfollow-${ATLAS.id}"]`} />,
	supportVisit: () => (
		<Feed looking entries={storyEntries(STORY_ITEMS, { source: "author" }).map(fixed)} />
	),
	notFound: () => (
		<StoryApp heading={STORY_INTL.t("feeds.show.notFound.title")}>
			<FeedNotFound intl={STORY_INTL} />
		</StoryApp>
	),
} satisfies Stories;

/** A row whose marks can only be looked at. */
function fixed(entry: ReturnType<typeof storyEntries>[number]) {
	return { ...entry, isFixed: true };
}
