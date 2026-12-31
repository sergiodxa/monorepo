/**
 * What the stories share: the texts the app ships, the document and the signed-in chrome a
 * controller puts around a page, and the records of one reader turned into the props a view
 * takes. The stories server adds the real stylesheets and script to the page itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { StoryFrames } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { BookmarkIcon, FolderIcon, InboxIcon, RssIcon, SettingsIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";

import type { ListPaging } from "~/app/http/controllers/list-paging";
import type { UserStore } from "~/app/models/user-store";
import type { AppLayout as AppLayoutView } from "~/resources/layouts/app";
import type { Timeline } from "~/resources/views/timeline";

import { navCopy, shortcutsCopy } from "~/app/http/controllers/chrome-copy";
import {
	taggingCopy,
	timelineCopy,
	timelineEntries,
} from "~/app/http/controllers/timeline-entries";
import { translate } from "~/app/initializers/i18n";
import { STORY_NOW } from "~/app/test/story-clock";
import { STORY_FEEDS, STORY_FOLDERS, STORY_ITEMS, STORY_TAGS } from "~/app/test/story-library";
import { landingTranslate } from "~/resources/components/marketing/figures";
import AppLayout, { FeedPalette, SidebarFeeds } from "~/resources/layouts/app";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, { MARKETING_TOKENS } from "~/resources/layouts/marketing";
import routes from "~/routes/web";

/** The app's own English translator, as a request publishes it on `ctx.intl`. */
export const STORY_INTL = translate("en").intl;

/** The language every story is written in, unless it is named after another. */
export const STORY_LOCALE = "en";

/** The Spanish translator, for the stories where longer words are what is being looked at. */
export const STORY_INTL_ES = translate("es").intl;

/** The language {@link STORY_INTL_ES} speaks. */
export const STORY_LOCALE_ES = "es";

/** The English translator the public pages use, with every figure they quote bound in. */
export const STORY_T = landingTranslate(STORY_INTL, STORY_LOCALE);

/** {@link STORY_T} in Spanish. */
export const STORY_T_ES = landingTranslate(STORY_INTL_ES, STORY_LOCALE_ES);

/** The assets of a page with nothing of its own to load. */
export const STORY_ASSETS: DocumentAssets = {
	stylesheets: [],
	script: { href: "data:text/javascript,", preloads: [], importMap: { imports: {} } },
};

/** The reader every signed-in story belongs to. */
export const STORY_VIEWER = {
	name: "Ada Lovelace",
	email: "ada@reader.example.com",
	avatar: "",
};

/** A list with one page, which is all there is above and below it. */
export const STORY_PLACEMENT: ListPaging.Placement = {
	start: 1,
	pageUrl: routes.reading.index.href(),
	returnTo: routes.reading.index.href(),
	cursors: { next: null, prev: null },
	continueSrc: null,
	resumeSrc: null,
	joinsBelow: false,
};

/** A page from the middle of a list, with a link off each end. */
export const STORY_MIDDLE: ListPaging.Placement = {
	...STORY_PLACEMENT,
	start: 26,
	cursors: { next: "?cursor=older", prev: "?cursor=newer" },
};

/**
 * Posts as the rows a list draws, dated against the stories' clock.
 *
 * @param items - The posts, in the order they are drawn.
 * @param options.source - What names each row's source: the feed on a list of many, the author on one feed's own page.
 * @param options.tagging - Whether each row carries its labels and the field that adds one.
 */
export function storyEntries(
	items: UserStore.Item[] = STORY_ITEMS,
	options: { source?: "feed" | "author"; tagging?: boolean } = {},
): Timeline.Entry[] {
	let titles =
		options.source === "author" ? null : new Map(STORY_FEEDS.map((feed) => [feed.id, feed.title]));
	return timelineEntries(
		{ intl: STORY_INTL, locale: STORY_LOCALE, now: STORY_NOW },
		items,
		titles,
		options.tagging,
	);
}

/** What every row of a list prints. */
export const STORY_TIMELINE_COPY = timelineCopy(STORY_INTL);

/** What the strip of labels prints, offering the labels the reader already has. */
export const STORY_TAGGING: Timeline.Tagging = {
	copy: taggingCopy(STORY_INTL),
	options: STORY_TAGS.map((tag) => tag.name),
	optionsId: "tag-options",
};

/** The document around a view that fills its window. */
export function StoryPage(handle: Handle<{ locale?: string; children: RemixNode }>) {
	return () => (
		<DocumentLayout assets={STORY_ASSETS} title="Reader" locale={handle.props.locale}>
			{handle.props.children}
		</DocumentLayout>
	);
}

/** A public page inside its header and footer. */
export function StoryLanding(
	handle: Handle<{ isSignedIn?: boolean; spanish?: boolean; children: RemixNode }>,
) {
	return () => {
		let { children, isSignedIn = false, spanish = false } = handle.props;
		return (
			<StoryPage locale={spanish ? STORY_LOCALE_ES : STORY_LOCALE}>
				<MarketingLayout t={spanish ? STORY_T_ES : STORY_T} isSignedIn={isSignedIn}>
					{children}
				</MarketingLayout>
			</StoryPage>
		);
	};
}

/** One band of a public page across the window, in the register its layout sets. */
export function StoryBand(
	handle: Handle<{
		spanish?: boolean;
		/** Whether to give a piece of a band the room its band would. */
		padded?: boolean;
		children: RemixNode;
	}>,
) {
	return () => (
		<StoryPage locale={handle.props.spanish ? STORY_LOCALE_ES : STORY_LOCALE}>
			<main
				mix={raw({
					...MARKETING_TOKENS,
					overflowX: "clip",
					padding: handle.props.padded ? "1.5rem" : undefined,
				})}
			>
				{handle.props.children}
			</main>
		</StoryPage>
	);
}

namespace StoryApp {
	export interface Props extends Partial<
		Pick<
			AppLayoutView.Props,
			| "actions"
			| "collapsed"
			| "description"
			| "header"
			| "headingLink"
			| "offered"
			| "primaryAction"
			| "searchQuery"
			| "status"
			| "tabs"
			| "tabsLabel"
			| "toasts"
		>
	> {
		heading: string;
		/** The page being read, which lights its row in the sidebar. */
		path?: string;
		/** The dialog or menu opened once the page is up, by its `id` and the command that opens it. */
		open?: { id: string; command: "show-modal" | "toggle-popover" };
		children: RemixNode;
	}
}

/** A signed-in page inside the app's own shell, whose sidebar {@link STORY_SIDEBAR} fills. */
export function StoryApp(handle: Handle<StoryApp.Props>) {
	return () => {
		let {
			children,
			collapsed = false,
			heading,
			open,
			offered = { posts: true, feeds: true, account: true },
			path = routes.reading.index.href(),
			searchQuery = "",
			...page
		} = handle.props;
		return (
			<AppLayout
				{...page}
				assets={STORY_ASSETS}
				documentTitle={heading}
				heading={heading}
				locale={STORY_LOCALE}
				nav={navCopy(STORY_INTL, { saving: true })}
				shortcuts={shortcutsCopy(STORY_INTL)}
				viewer={STORY_VIEWER}
				accountHref="https://auth.example.com/account"
				offered={offered}
				collapsed={collapsed}
				currentPath={path}
				sidebarFeedsSrc={`${routes.sidebar.feeds.href()}?${new URLSearchParams({ path })}`}
				searchQuery={searchQuery}
			>
				{children}
				{open && (
					<button
						type="button"
						hidden
						commandfor={open.id}
						command={open.command}
						data-story-press=""
					/>
				)}
			</AppLayout>
		);
	};
}

/** Presses the first control matching `selector` inside `children`, for one a view renders itself. */
export function StoryPress(handle: Handle<{ selector: string; children: RemixNode }>) {
	return () => (
		<div data-story-press={handle.props.selector} mix={raw({ display: "contents" })}>
			{handle.props.children}
		</div>
	);
}

/** A feed as the sidebar's row draws it. */
function sidebarFeed(feed: UserStore.FeedSummary): SidebarFeeds.Feed {
	return {
		id: feed.id,
		title: feed.title,
		imageUrl: feed.imageUrl,
		unreadCount: feed.unreadCount,
		unreadLabel: unreadLabel(feed.unreadCount),
	};
}

/** A count of waiting posts said in full, or `null` where nothing waits. */
function unreadLabel(count: number): string | null {
	return count > 0 ? STORY_INTL.t("feeds.unread", { count }) : null;
}

/** The feeds of `feeds` as one band of the sidebar, with what they add up to. */
function sidebarBand(feeds: UserStore.FeedSummary[]) {
	let unreadCount = feeds.reduce((sum, feed) => sum + feed.unreadCount, 0);
	return { feeds: feeds.map(sidebarFeed), unreadCount, unreadLabel: unreadLabel(unreadCount) };
}

/** The palette that jumps to a feed, a folder or a place, over the reader's own library. */
export function StoryPalette(_handle: Handle) {
	let { t } = STORY_INTL;
	return () => (
		<FeedPalette
			labels={{
				title: t("nav.palette.title"),
				open: t("nav.palette.open"),
				placeholder: t("nav.palette.placeholder"),
				results: t("nav.palette.results"),
				back: t("nav.palette.back"),
				close: t("nav.palette.close"),
			}}
			copy={{
				recent: t("nav.palette.recent"),
				noResults: t("nav.palette.noResults"),
				noResultsHint: t("nav.palette.noResultsHint"),
			}}
			places={{
				label: t("nav.palette.places"),
				items: [
					{
						id: "place-reading",
						title: t("nav.reading"),
						href: routes.reading.index.href(),
						icon: <InboxIcon size={16} />,
					},
					{
						id: "place-saved",
						title: t("nav.saved"),
						href: routes.saved.href(),
						icon: <BookmarkIcon size={16} />,
					},
					{
						id: "place-settings",
						title: t("nav.settings"),
						href: routes.settings.href(),
						icon: <SettingsIcon size={16} />,
					},
				],
			}}
			folders={{
				label: t("nav.folders"),
				items: STORY_FOLDERS.map((folder) => ({
					id: folder.id,
					title: folder.title,
					href: routes.folder.href({ folder: folder.id }),
					icon: <FolderIcon size={16} />,
				})),
			}}
			feeds={{
				label: t("nav.feeds"),
				items: STORY_FEEDS.map((feed) => ({
					id: feed.id,
					title: feed.title,
					href: routes.feed.href({ feed: feed.id }),
					icon: <RssIcon size={16} />,
				})),
			}}
		/>
	);
}

/** The sidebar's feeds in every band it has, with the row of `currentPath` lit. */
export function StorySidebarFeeds(handle: Handle<{ currentPath: string }>) {
	let { t } = STORY_INTL;
	return () => (
		<SidebarFeeds
			searchesLabel={t("searches.label")}
			searches={[
				{ id: "search_ferry", label: "Night ferry", href: "/reading?q=night+ferry" },
				{ id: "search_releases", label: "Releases to try", href: "/reading?q=release&show=unread" },
			]}
			pinned={{
				label: t("nav.pinned"),
				...sidebarBand(STORY_FEEDS.filter((feed) => feed.pinnedAt !== null)),
			}}
			quiet={{
				label: t("nav.quiet"),
				...sidebarBand(STORY_FEEDS.filter((feed) => feed.id === "feed_atlas")),
			}}
			currentPath={handle.props.currentPath}
			label={t("nav.feeds")}
			listLabel={t("nav.subscriptions")}
			foldersLabel={t("nav.folders")}
			folders={STORY_FOLDERS.map((folder) => ({
				id: folder.id,
				title: folder.title,
				href: routes.folder.href({ folder: folder.id }),
				...sidebarBand(STORY_FEEDS.filter((feed) => feed.folderId === folder.id)),
			}))}
			feeds={[]}
		/>
	);
}

/** What fills the sidebar of every {@link StoryApp}, to spread into a story file's `frames`. */
export const STORY_SIDEBAR = {
	[routes.sidebar.feeds.href()]: (url: URL) => (
		<>
			<StoryPalette />
			<StorySidebarFeeds currentPath={url.searchParams.get("path") ?? ""} />
		</>
	),
} satisfies StoryFrames;
