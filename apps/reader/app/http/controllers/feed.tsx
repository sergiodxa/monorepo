/**
 * Single-feed controller for `GET /reading/:feed`: one feed's posts, read and unread
 * alike, newest first, headed by the feed's name — which is the link to the site behind it
 * — and, on that same line, the ways to act on the feed as a whole: check it now, take its
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";

import { parsePageParams } from "@sdxc/pagination";
import { isFailure } from "@sdxc/result";
import { Badge } from "@sdxc/ui";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { FeedStatus } from "~/database/feed-schema";
import type { FeedPage as FeedPageView } from "~/resources/views/reading/feed";

import { chrome } from "~/app/http/controllers/chrome";
import { PARAMETERS_PARAM } from "~/app/http/controllers/feeds/link-parameters";
import { NOTIFY_PARAM } from "~/app/http/controllers/feeds/notify";
import { PIN_PARAM } from "~/app/http/controllers/feeds/pin";
import { MARKED_PARAM } from "~/app/http/controllers/feeds/read";
import { CHECKED_PARAM } from "~/app/http/controllers/feeds/refresh";
import { VELOCITY_PARAM } from "~/app/http/controllers/feeds/velocity";
import { FOLDER_PARAM } from "~/app/http/controllers/folders/create";
import { placePage } from "~/app/http/controllers/list-paging";
import {
	exactDate,
	shortDate,
	timelineCopy,
	timelineEntries,
} from "~/app/http/controllers/timeline-entries";
import { isFrameRequest } from "~/app/http/frames";
import { getViewer } from "~/app/http/middleware/auth";
import requireUser from "~/app/http/middleware/require-user";
import { features } from "~/app/initializers/flags";
import { feedStore } from "~/app/models/feed-store";
import { userStore } from "~/app/models/user-store";
import { offers } from "~/app/services/support/visited-viewer";
import AppLayout from "~/resources/layouts/app";
import FeedPage, { FeedActions, FeedNotFound } from "~/resources/views/reading/feed";
import StalePlace from "~/resources/views/reading/stale-place";
import Timeline from "~/resources/views/timeline";
import routes from "~/routes/web";

/**
 * The URL of one page of a feed, which is what the timeline's older and newer links carry:
 * the cursor alone would resolve against whatever page the browser is on.
 *
 * @param feedId - The feed being paged through.
 * @param cursor - The boundary the store minted, or `null` for the newest page.
 * @param extra - Parameters this page's address has to carry beyond the cursor.
 */
function feedUrl(
	feedId: string,
	cursor: string | null,
	extra: Record<string, string> = {},
): string {
	let params = new URLSearchParams();
	if (cursor !== null) params.set("cursor", cursor);
	for (let [name, value] of Object.entries(extra)) params.set(name, value);

	let base = routes.feed.href({ feed: feedId });
	let query = params.toString();
	return query.length === 0 ? base : `${base}?${query}`;
}

/** What an action has to report, before the request's translator has put it in words. */
interface Note {
	/** The sentence in the reader's language, from the request's translator. */
	text: (t: Translate) => string;
	color: FeedPageView.Note["color"];
}

/**
 * The copy and tone for the outcome a check-now redirect carries, or `null` when this is
 * an ordinary visit. `missing` needs no entry: a feed the reader does not follow renders
 * the not-found page above, which never reaches this.
 *
 * @param checked - The redirect's `checked` parameter, as it arrived.
 */
function checkNote(checked: string | null): Note | null {
	if (checked === "new") return { text: (t) => t("feeds.check.new"), color: "success" };
	if (checked === "none") return { text: (t) => t("feeds.check.none"), color: "success" };
	if (checked === "failed") return { text: (t) => t("feeds.check.failed"), color: "warning" };
	return null;
}

/**
 * The copy and tone for the outcome a mark-feed-read redirect carries, or `null` when
 * this is an ordinary visit. Only a run of decimal digits is a count, so a parameter
 * somebody typed by hand reports nothing rather than a number read out of it.
 *
 * @param marked - The redirect's `marked` parameter, as it arrived.
 */
function markNote(marked: string | null): Note | null {
	if (marked === null || !/^\d+$/.test(marked)) return null;

	let count = Number(marked);
	if (count === 0) return { text: (t) => t("timeline.nothingToMark"), color: "neutral" };
	return { text: (t) => t("timeline.markedRead", { count }), color: "success" };
}

/**
 * The copy and tone for the outcome a pin submission redirects back with, or `null` when
 * this is an ordinary visit. `missing` needs no entry: a feed the reader does not follow
 * renders the not-found page, which never reaches this.
 *
 * @param pin - The redirect's `pin` parameter, as it arrived.
 */
function pinNote(pin: string | null): Note | null {
	if (pin === "pinned") return { text: (t) => t("feeds.pin.pinned"), color: "success" };
	if (pin === "unpinned") return { text: (t) => t("feeds.pin.unpinned"), color: "success" };
	if (pin === "full") return { text: (t) => t("feeds.pin.full"), color: "warning" };
	return null;
}

/**
 * The copy and tone for the outcome an opt-in redirects back with, or `null` when this is
 * an ordinary visit.
 *
 * @param notify - The redirect's `notify` parameter, as it arrived.
 */
function notifyNote(notify: string | null): Note | null {
	if (notify === "on") return { text: (t) => t("notifications.feed.turnedOn"), color: "success" };
	if (notify === "off") return { text: (t) => t("notifications.feed.turnedOff"), color: "success" };
	return null;
}

/**
 * The copy and tone for the outcome a link-parameters submission redirects back with, or
 * `null` when this is an ordinary visit.
 *
 * @param parameters - The redirect's `parameters` parameter, as it arrived.
 */
function parametersNote(parameters: string | null): Note | null {
	if (parameters === "kept")
		return { text: (t) => t("feeds.linkParameters.kept"), color: "success" };
	if (parameters === "stripped")
		return { text: (t) => t("feeds.linkParameters.stripped"), color: "success" };
	return null;
}

/**
 * The copy and tone for the outcome a velocity submission redirects back with, or `null`
 * when this is an ordinary visit. `missing` needs no entry: a feed the reader does not
 * follow renders the not-found page above, which never reaches this.
 *
 * @param velocity - The redirect's `velocity` parameter, as it arrived.
 */
function velocityNote(velocity: string | null): Note | null {
	if (velocity === "saved") return { text: (t) => t("feeds.velocity.saved"), color: "success" };
	if (velocity === "invalid") return { text: (t) => t("feeds.velocity.invalid"), color: "warning" };
	return null;
}

/**
 * The copy and tone for the outcome a filing submission redirects back with, or `null`
 * when this is an ordinary visit. `missing` needs no entry: a feed the reader does not
 * follow renders the not-found page above, which never reaches this.
 *
 * @param folder - The redirect's `folder` parameter, as it arrived.
 */
function folderNote(folder: string | null): Note | null {
	if (folder === "filed") return { text: (t) => t("folders.file.filed"), color: "success" };
	if (folder === "unfiled") return { text: (t) => t("folders.file.unfiled"), color: "success" };
	if (folder === "gone") return { text: (t) => t("folders.file.gone"), color: "warning" };
	if (folder === "invalid") return { text: (t) => t("folders.invalid"), color: "warning" };
	if (folder === "locked") return { text: (t) => t("folders.notEntitled"), color: "warning" };
	return null;
}

/**
 * The `feeds.status.*` key naming each outcome that counts as a failed check. A refresh
 * that recorded `ok` or `not_modified` succeeded, and a success resets the failure count,
 * so those two outcomes leave a feed with nothing to report.
 */
const FAILURE_STATUS_KEYS: Partial<
	Record<FeedStatus, `feeds.status.${"http_error" | "network_error" | "parse_error"}`>
> = {
	http_error: "feeds.status.http_error",
	network_error: "feeds.status.network_error",
	parse_error: "feeds.status.parse_error",
};

/**
 * How many posts one page of a feed holds, which is the number the queue shows too: the
 * two surfaces are the same list of the same rows, and a page is sized to arrive under a
 * reader scrolling rather than to be complete.
 */
const PAGE_SIZE = 25;

/** GET /reading/:feed — one feed, its health and its posts. */
export default createAction(routes.feed, {
	middleware: [requireUser],
	async handler(ctx) {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let { feed: feedId } = s.parse(s.object({ feed: s.string() }), ctx.params);
		let store = userStore(viewer.id);

		let feed = await store.getFeed(feedId);

		if (!feed) {
			return ctx.render(
				<AppLayout
					assets={ctx.assets}
					documentTitle={ctx.intl.t("feeds.show.notFound.title")}
					heading={ctx.intl.t("feeds.show.notFound.title")}
					locale={ctx.locale}
					{...await chrome(ctx)}
				>
					<FeedNotFound intl={ctx.intl} />
				</AppLayout>,
				{ status: 404 },
			);
		}

		/**
		 * A malformed paging parameter falls back to the newest page, which is what this URL
		 * shows without one, rather than to an error page the reader can do nothing about.
		 */
		let params = parsePageParams(ctx.url.searchParams);
		let cursor = isFailure(params) ? null : params.data.cursor;

		let page = await store.feedTimeline(feedId, { cursor, limit: PAGE_SIZE });

		/**
		 * A cursor the store no longer decodes leaves the reader holding a place that is
		 * gone, so the newest page is shown with a note saying where they landed.
		 */
		let isStaleCursor = !page.ok;
		if (!page.ok) page = await store.feedTimeline(feedId, { cursor: null, limit: PAGE_SIZE });
		if (!page.ok) throw new Error("The first page of a timeline decodes without a cursor");

		/**
		 * Each action redirects here carrying its own parameter and no other, so the page has
		 * one outcome to report and one line to report it in. A URL arriving with both was
		 * assembled by hand, and the marking is the one that moved posts, so it speaks.
		 */
		let note =
			markNote(ctx.url.searchParams.get(MARKED_PARAM)) ??
			checkNote(ctx.url.searchParams.get(CHECKED_PARAM)) ??
			velocityNote(ctx.url.searchParams.get(VELOCITY_PARAM)) ??
			pinNote(ctx.url.searchParams.get(PIN_PARAM)) ??
			notifyNote(ctx.url.searchParams.get(NOTIFY_PARAM)) ??
			parametersNote(ctx.url.searchParams.get(PARAMETERS_PARAM)) ??
			folderNote(ctx.url.searchParams.get(FOLDER_PARAM));

		/**
		 * The page is headed by the feed's own name, so naming it again on every row below
		 * says nothing; the author is what tells one of this feed's posts from another.
		 */
		let entries = timelineEntries(
			ctx,
			page.items,
			null,
			false,
			feed.keepLinkParameters ? new Set([feed.id]) : new Set<string>(),
		);

		/**
		 * An author every post on the page shares is the feed's own name said again on every
		 * row, which the heading above them already says once.
		 */
		let authors = new Set(entries.map((entry) => entry.source));
		if (authors.size === 1) for (let entry of entries) entry.source = null;

		/**
		 * Where this page sits in the feed and what the ways off both ends of it are, worked
		 * out by the same code the queue uses: the two surfaces hold different posts and page
		 * through them identically.
		 */
		let place = placePage({
			address: (at, extra) => feedUrl(feedId, at, extra),
			params: ctx.url.searchParams,
			cursor,
			isStaleCursor,
			rows: entries.length,
			pageSize: PAGE_SIZE,
			cursors: page.cursors,
		});

		/**
		 * What a list is allowed to do beyond printing its rows, both of which a reader can be
		 * put back to the far side of without a deploy: fetching the page below as they arrive
		 * at it, and keeping a post out of everything that empties the queue.
		 */
		let [paging, saving] = await Promise.all([
			ctx.flags.get(features.infinitePagination),
			ctx.flags.get(features.savedPosts),
		]);

		let placement = paging ? place : { ...place, continueSrc: null, resumeSrc: null };

		/**
		 * A frame asked for the piece continuing a feed already on screen, so it is answered
		 * with that piece: the rows, numbered on from the page it continues, and whatever
		 * carries the reader on from the end it continues.
		 */
		if (isFrameRequest(ctx.request)) {
			return ctx.render(
				isStaleCursor ? (
					/**
					 * The cursor the page above minted no longer decodes, so the list stops here and
					 * says so rather than starting again from the newest page underneath itself.
					 */
					<StalePlace intl={ctx.intl} href={routes.feed.href({ feed: feedId })} />
				) : (
					<Timeline
						entries={entries}
						copy={timelineCopy(ctx.intl)}
						saving={saving}
						{...placement}
					/>
				),
			);
		}

		/**
		 * What the publisher says this feed is, and how the last checks of it went. A reader
		 * asks after a feed's health while they are looking at the feed, so it is read here
		 * rather than off a list of every feed they follow.
		 */
		let [health, folders] = await Promise.all([
			feedStore(feed.feedId).health(),
			/**
			 * The folders this feed could be filed into, read below the frame branch above so
			 * paging the list costs nothing. It is a short table and the whole of it fits in
			 * the control that offers it.
			 */
			store.listFolders(),
		]);

		let statusKey = health?.status ? FAILURE_STATUS_KEYS[health.status] : undefined;

		let failures = health?.failureCount ?? 0;

		let failureLabel =
			failures > 0 && statusKey
				? ctx.intl.t("feeds.show.failingBecause", {
						failures: ctx.intl.t("feeds.show.failing", { count: failures }),
						reason: ctx.intl.t(statusKey),
					})
				: null;

		let lastFetchedAt = health?.lastFetchedAt ?? null;

		let checkedLabel =
			lastFetchedAt === null
				? ctx.intl.t("feeds.show.neverChecked")
				: ctx.intl.t("feeds.show.checked", {
						date: shortDate(lastFetchedAt, ctx.locale, Date.now()),
					});

		/**
		 * What the feed actually publishes, against what this reader asked to keep of it. The
		 * rate is measured once for the feed and shared by everybody following it, so a busy
		 * feed is known to be busy the first time anybody looks.
		 */
		let postsPerDay = health?.postsPerDay ?? null;

		/**
		 * The reader's own copy of that rate, written down where the number was asked for
		 * anyway, and only by the reader looking themselves. It is what the rail's quiet group is derived from, so nothing walks the
		 * subscriptions to keep it and nobody is asked to restate a measurement.
		 */
		if (!viewer.visit) await store.recordPublishingRate(feedId, postsPerDay);

		/**
		 * How much a feed has to publish before the question is worth a reader's attention is
		 * a judgement about people rather than about storage, and nobody has yet watched one
		 * being asked.
		 */
		let busyRate = await ctx.flags.get(features.velocitySuggestionRate);

		let isBusy = feed.velocity === "evergreen" && postsPerDay !== null && postsPerDay >= busyRate;

		let leavesFeeds = offers("feeds:delete");

		return ctx.render(
			<AppLayout
				assets={ctx.assets}
				documentTitle={feed.title}
				heading={feed.title}
				/**
				 * When the feed was last looked at, under its name: a feed that is fine says only
				 * this, so the badge beside the name appearing means something is wrong.
				 */
				description={
					<span title={lastFetchedAt === null ? undefined : exactDate(lastFetchedAt, ctx.locale)}>
						{checkedLabel}
					</span>
				}
				status={
					failureLabel ? (
						<Badge color="danger" variant="secondary">
							{failureLabel}
						</Badge>
					) : undefined
				}
				/**
				 * On the feed's own line, so acting on the whole feed costs a click rather than a
				 * scroll past every post it ever published.
				 */
				actions={
					<FeedActions
						intl={ctx.intl}
						feed={feed}
						folders={folders}
						changes={offers("feeds:write")}
						changesPosts={offers("posts:write")}
						leavesFeeds={leavesFeeds}
					/>
				}
				/** The feed's name is the link to the site behind it, for a feed that names one. */
				headingLink={
					feed.siteUrl
						? { href: feed.siteUrl, label: ctx.intl.t("feeds.show.visitSite") }
						: undefined
				}
				locale={ctx.locale}
				{...await chrome(ctx)}
			>
				<FeedPage
					intl={ctx.intl}
					feed={feed}
					entries={entries}
					placement={placement}
					saving={saving}
					leavesFeeds={leavesFeeds}
					note={note && { message: note.text(ctx.intl.t), color: note.color }}
					busyRate={isBusy ? postsPerDay : null}
					isStale={isStaleCursor}
				/>
			</AppLayout>,
		);
	},
});
