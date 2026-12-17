/**
 * The chrome's own copy, the reader wearing it, and the feeds the rail lists under its Feeds
 * heading, which every signed-in page hands the layout along with what that page itself shows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Client } from "@sdxc/flags";
import type { I18n } from "@sdxc/i18n";

import { WorkerKVCache } from "@sdxc/cache/worker-kv";
import { isFailure } from "@sdxc/result";
import { readAppShellCookie } from "@sdxc/ui/app/app-shell";
import { env, waitUntil } from "cloudflare:workers";

import type { UserStore } from "~/app/models/user-store";
import type { Shortcuts } from "~/resources/components/shortcuts";
import type { AppLayout } from "~/resources/layouts/app";

import { FRAME_PARAM } from "~/app/http/frames";
import { getViewer } from "~/app/http/middleware/auth";
import { features } from "~/app/initializers/flags";
import { userStore } from "~/app/models/user-store";
import { accountPortalUrl } from "~/app/services/account-portal";
import { proxiedImage } from "~/app/services/media";
import { offers } from "~/app/services/support/visited-viewer";
import { QUIET_POSTS_PER_DAY } from "~/database/schema";
import { SEARCH_PARAM } from "~/resources/layouts/app";
import routes from "~/routes/web";

/**
 * How long a reader's cached rail list stands. Every count the reader moves themselves is
 * purged as they move it, so this covers only what arrives while they are not looking: the
 * posts a feed published, which are polled once a day and reach the reader when they next
 */
const RAIL_TTL = "5 minutes";

/**
 * Namespace for a reader's rail list inside the KV this app shares between the sessions,
 * the provider's discovery document and this, each kept apart by its own prefix.
 */
const RAIL_KEY_PREFIX = "reader:sidebar-feeds";

/** What drawing the chrome needs off the request. */
export interface ChromeContext {
	intl: I18n;
	/** What the chrome is allowed to offer, which the request's own client answers. */
	flags: Client;
	/** Where the reader is, which is what marks the one thing in the chrome they are on. */
	url: URL;
	/** The request's language, which orders the rail's feeds by their names. */
	locale: string;
	/** The request, whose cookie says whether the sidebar was left collapsed. */
	request: Request;
}

/**
 * One feed as the cache holds it: the four fields a sidebar row is drawn from and nothing
 * else. Anything more would make this a second copy of the subscription list, which is the
 * shape a cache rots in.
 */
export interface CachedFeed {
	id: string;
	title: string;
	unreadCount: number;
	/** The mark the publisher puts on their own feed, or `null` for one that puts none. */
	imageUrl: string | null;
	/** The folder it is filed in, or `null` for a feed the reader has not filed. */
	folderId: string | null;
	/**
	 * That folder's name, carried here beside the id so the rail draws its headings from
	 * the list it already holds rather than reading the folders a second time.
	 */
	folderTitle: string | null;
	/** When the reader pinned it, or `null` for a subscription they have not pinned. */
	pinnedAt: number | null;
	/**
	 * What the feed publishes, in posts per day, as its own object measured it, or `null`
	 * before anything has reported one. It is what the quiet group is derived from, so the
	 * reader is never asked to restate a rate the system already measured.
	 */
	postsPerDay: number | null;
}

/**
 * One folder as the rail draws it: the feeds filed there and what they add up to. The
 * count is the sum of the counts beneath it rather than a number of its own, so a
 * heading showing eleven shows it because the rows under it show four, three, three and
 */
export interface RailFolder {
	id: string;
	title: string;
	feeds: CachedFeed[];
	unreadCount: number;
}

/**
 * Namespace for a reader's kept queries, beside their rail list and apart from it: the two
 * change on different events, so one going stale never drops the other.
 */
const SEARCHES_KEY_PREFIX = "reader:sidebar-searches";

/** Where a reader's rail list is kept. */
function railKey(subject: string): string {
	return `${RAIL_KEY_PREFIX}:${subject}`;
}

/** Where a reader's kept queries are kept. */
function searchesKey(subject: string): string {
	return `${SEARCHES_KEY_PREFIX}:${subject}`;
}

/**
 * One kept query as the cache holds it: the three fields the rail's address is built from,
 * and the name it is drawn under.
 */
export interface CachedSearch {
	id: string;
	name: string;
	query: string;
	readState: UserStore.ReadState;
	/** The subscription it is scoped to, or `null` for one across every followed feed. */
	feedId: string | null;
}

/**
 * Drops a reader's cached queries, so the next rail they are shown lists what they now
 * hold. Called by the two controllers that change that list, as they change it.
 *
 * @param subject - The reader whose kept queries are now out of date.
 */
export async function forgetRailSearches(subject: string): Promise<void> {
	await railCache().delete(searchesKey(subject));
}

/**
 * The queries the rail lists, from the cache where it holds them and from the reader's own
 * object where it does not.
 *
 * @param subject - The reader whose kept queries are being drawn.
 * @returns Every query they kept, or none where neither the cache nor the object answers, since a rail missing a band is a page a reader can still read and act on.
 */
export async function railSearches(subject: string): Promise<CachedSearch[]> {
	let cached = await railCache().fetch<CachedSearch[]>(
		searchesKey(subject),
		async () => {
			let kept = await userStore(subject).listSearches();

			return kept.map((search) => ({
				id: search.id,
				name: search.name,
				query: search.query,
				readState: search.readState,
				feedId: search.feedId,
			}));
		},
		{ ttl: RAIL_TTL },
	);

	if (isFailure(cached)) return [];

	/**
	 * Read field by field rather than trusted whole: an entry written before a field was
	 * added is still in KV until it expires, and a row drawn from one is a row a reader sees.
	 */
	return cached.data.map((search) => ({
		id: search.id,
		name: search.name,
		query: typeof search.query === "string" ? search.query : "",
		readState:
			search.readState === "unread" || search.readState === "read" ? search.readState : "all",
		feedId: typeof search.feedId === "string" ? search.feedId : null,
	}));
}

/** The KV-backed cache, built per call because the binding is read off the invocation. */
function railCache(): WorkerKVCache {
	return new WorkerKVCache(env.KV, { waitUntil });
}

/**
 * Drops a reader's cached rail list, so the next page they are shown counts their feeds
 * afresh. Called by every controller that changes what the rail draws, which is every
 * controller that marks something read, follows a feed, or lets one go.
 *
 * @param subject - The reader whose list is now out of date.
 */
export async function forgetRailFeeds(subject: string): Promise<void> {
	await railCache().delete(railKey(subject));
}

/**
 * The feeds the rail lists, from the cache where it holds one and from the reader's own
 * object where it does not.
 *
 * @param subject - The reader whose subscriptions are being drawn.
 * @returns Every feed the reader follows, or none of them when neither the cache nor the object answers, since a rail missing its list is a page a reader can still read and act on.
 */
export async function railFeeds(subject: string): Promise<CachedFeed[]> {
	let cached = await railCache().fetch<CachedFeed[]>(
		railKey(subject),
		async () => {
			let followed = await userStore(subject).listFeeds();

			/**
			 * A publisher's mark is drawn through this app's own media route, so the rail costs
			 * a reader no request to any host but this one. The signed address is minted here
			 * rather than as the rail is drawn, so a session's worth of pages pays for it once.
			 */
			let marks = await Promise.all(followed.map((feed) => proxiedImage(feed.imageUrl)));

			return followed.map((feed, index) => ({
				id: feed.id,
				title: feed.title,
				unreadCount: feed.unreadCount,
				imageUrl: marks[index] ?? null,
				folderId: feed.folderId,
				folderTitle: feed.folderTitle,
				pinnedAt: feed.pinnedAt,
				postsPerDay: feed.postsPerDay,
			}));
		},
		{ ttl: RAIL_TTL },
	);

	if (isFailure(cached)) return [];

	/**
	 * Read field by field rather than trusted whole: an entry written before a field was
	 * added is still in KV until it expires, and a row drawn from one is a row a reader
	 * sees. Anything the entry does not carry reads as a feed without it.
	 */
	return cached.data.map((feed) => ({
		id: feed.id,
		title: feed.title,
		unreadCount: feed.unreadCount,
		imageUrl: typeof feed.imageUrl === "string" ? feed.imageUrl : null,
		folderId: typeof feed.folderId === "string" ? feed.folderId : null,
		folderTitle: typeof feed.folderTitle === "string" ? feed.folderTitle : null,
		pinnedAt: typeof feed.pinnedAt === "number" ? feed.pinnedAt : null,
		postsPerDay: typeof feed.postsPerDay === "number" ? feed.postsPerDay : null,
	}));
}

/**
 * The rail's feeds in the order their names read, so a reader looking for one by name runs
 * their eye down the column rather than remembering when they followed it.
 *
 * @param feeds - The feeds as they were cached or read.
 * @param locale - The request's language.
 */
export function sortByTitle(feeds: CachedFeed[], locale: string): CachedFeed[] {
	let collator = new Intl.Collator(locale);
	return [...feeds].sort((one, other) => collator.compare(one.title, other.title));
}

/**
 * The rail's folders, each holding the feeds filed in it, in the order their names read.
 * Both the grouping and the counts come off the list the request already holds, so drawing
 * the rail under folder names costs the same read it costs without them.
 *
 * @param feeds - The feeds as they were cached or read.
 * @param locale - The request's language, which orders the names.
 * @returns The folders, the feeds a reader pinned, the ones left unfiled, and the quiet ones the rail draws last.
 */
export function groupByFolder(
	feeds: CachedFeed[],
	locale: string,
): { folders: RailFolder[]; unfiled: CachedFeed[]; pinned: CachedFeed[]; quiet: CachedFeed[] } {
	let byId = new Map<string, RailFolder>();
	let unfiled: CachedFeed[] = [];
	let pinned: CachedFeed[] = [];
	let quiet: CachedFeed[] = [];

	for (let feed of sortByTitle(feeds, locale)) {
		/**
		 * A feed the reader pinned is drawn where they put it and nowhere else. It is their
		 * own answer about this subscription, and it is the escape hatch out of the derived
		 * group below without there being a setting for one.
		 */
		if (feed.pinnedAt !== null) {
			pinned.push(feed);
			continue;
		}

		if (feed.folderId === null) {
			/**
			 * Nobody grouped it and it publishes almost nothing, so it goes in the group that
			 * keeps it from being buried by a feed that publishes hourly.
			 */
			if (feed.postsPerDay !== null && feed.postsPerDay < QUIET_POSTS_PER_DAY) {
				quiet.push(feed);
				continue;
			}

			unfiled.push(feed);
			continue;
		}

		let folder = byId.get(feed.folderId) ?? {
			id: feed.folderId,
			/** A feed cached before the name was carried names its folder by nothing else. */
			title: feed.folderTitle ?? feed.folderId,
			feeds: [],
			unreadCount: 0,
		};

		folder.feeds.push(feed);
		folder.unreadCount += feed.unreadCount;
		byId.set(feed.folderId, folder);
	}

	let collator = new Intl.Collator(locale);
	let folders = [...byId.values()].sort((one, other) => collator.compare(one.title, other.title));

	return { folders, unfiled, pinned, quiet };
}

/**
 * What {@link FRAME_PARAM} carries for the sidebar's feed band, which says the answer is
 * that band rather than a page.
 */
const FRAME_FEEDS = "feeds";

/**
 * The parameter the band's address carries beside it, naming the page the sidebar is being
 * drawn beside. The band is fetched on its own, so which of its rows to light is the one
 * thing it cannot work out from its own address.
 */
export const SIDEBAR_PATH_PARAM = "on";

/**
 * Where the sidebar's feed band is fetched from while a reader is on `currentPath`.
 *
 * @param currentPath - The page the sidebar is drawn beside, which lights one of its rows.
 */
export function sidebarFeedsSrc(currentPath: string): string {
	let params = new URLSearchParams({
		[FRAME_PARAM]: FRAME_FEEDS,
		[SIDEBAR_PATH_PARAM]: currentPath,
	});

	return `${routes.sidebar.feeds.href()}?${params}`;
}

/**
 * The sections' names, the signed-in reader, and where the sidebar's feed band is fetched
 * from, spread into the layout by every page that wears it.
 *
 * @param ctx - The request, for the dictionary the names are read from.
 * @returns Every prop the layout's own chrome is drawn from, ready to spread.
 * @throws If nobody is signed in, which `requireUser` answers for before a page renders.
 */
export async function chrome(ctx: ChromeContext): Promise<{
	nav: AppLayout.Nav;
	shortcuts: Shortcuts.Copy;
	viewer: AppLayout.Viewer;
	accountHref: string;
	offered: AppLayout.Offered;
	sidebarFeedsSrc: string;
	currentPath: string;
	searchQuery: string;
	collapsed: boolean;
}> {
	let viewer = getViewer();
	if (!viewer) throw new Error("requireUser must run before a page renders its chrome");

	/** A sidebar naming a list nothing can put a post into is a door onto an empty room. */
	let saving = await ctx.flags.get(features.savedPosts);

	return {
		currentPath: ctx.url.pathname,
		/**
		 * What the reader last searched for, put back in the rail's box so refining a search
		 * edits the words rather than retyping them. It reaches the page as an attribute
		 * value, which the renderer escapes quote and all.
		 */
		searchQuery: ctx.url.searchParams.get(SEARCH_PARAM) ?? "",
		nav: {
			label: ctx.intl.t("nav.label"),
			reading: ctx.intl.t("nav.reading"),
			saved: saving ? ctx.intl.t("nav.saved") : null,
			searchLabel: ctx.intl.t("search.label"),
			searchPlaceholder: ctx.intl.t("search.placeholder"),
			openSidebar: ctx.intl.t("nav.openSidebar"),
			closeSidebar: ctx.intl.t("nav.closeSidebar"),
			skip: ctx.intl.t("nav.skip"),
			collapse: ctx.intl.t("nav.collapse"),
			help: ctx.intl.t("nav.help"),
			paletteTrigger: ctx.intl.t("nav.palette.trigger"),
			toasts: ctx.intl.t("nav.toasts"),
			dismiss: ctx.intl.t("nav.dismiss"),
			settings: ctx.intl.t("nav.settings"),
			account: ctx.intl.t("nav.account"),
			manageAccount: ctx.intl.t("nav.manageAccount"),
			logout: ctx.intl.t("nav.logout"),
		},
		/**
		 * The panel listing every key renders only in a browser, so it has no dictionary of
		 * its own to read: every line it prints is translated here and travels with it.
		 */
		shortcuts: {
			open: ctx.intl.t("shortcuts.open"),
			description: ctx.intl.t("shortcuts.description"),
			close: ctx.intl.t("shortcuts.close"),
			or: ctx.intl.t("shortcuts.or"),
			noUnread: ctx.intl.t("shortcuts.noUnread"),
			groups: {
				reading: ctx.intl.t("shortcuts.groups.reading"),
				feeds: ctx.intl.t("shortcuts.groups.feeds"),
				general: ctx.intl.t("shortcuts.groups.general"),
				other: ctx.intl.t("shortcuts.groups.other"),
			},
			keys: {
				nextPost: ctx.intl.t("shortcuts.keys.nextPost"),
				previousPost: ctx.intl.t("shortcuts.keys.previousPost"),
				nextUnread: ctx.intl.t("shortcuts.keys.nextUnread"),
				openPost: ctx.intl.t("shortcuts.keys.openPost"),
				markRead: ctx.intl.t("shortcuts.keys.markRead"),
				savePost: ctx.intl.t("shortcuts.keys.savePost"),
				checkFeeds: ctx.intl.t("shortcuts.keys.checkFeeds"),
				nextFeed: ctx.intl.t("shortcuts.keys.nextFeed"),
				previousFeed: ctx.intl.t("shortcuts.keys.previousFeed"),
				search: ctx.intl.t("shortcuts.keys.search"),
				/** The palette's own label, so its key lists once when the palette registers it. */
				goTo: ctx.intl.t("nav.palette.open"),
				help: ctx.intl.t("shortcuts.keys.help"),
			},
		},
		viewer: { name: viewer.name, email: viewer.email, avatar: viewer.avatar },
		accountHref: accountPortalUrl(new URL(routes.settings.href(), ctx.url)),
		/** A visit ends from the strip above the page, so its chrome carries no way out. */
		offered: {
			posts: offers("posts:read"),
			feeds: offers("feeds:read"),
			account: viewer.visit === undefined,
		},
		sidebarFeedsSrc: sidebarFeedsSrc(ctx.url.pathname),
		/** Read on the server, so the first paint draws the sidebar at the width it was left. */
		collapsed: readAppShellCookie(ctx.request.headers.get("Cookie")),
	};
}
