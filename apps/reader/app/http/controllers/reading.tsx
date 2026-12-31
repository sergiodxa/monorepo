/**
 * Reading-queue controller for `GET /reading`: the posts of every followed feed, newest
 * first, and the app's landing spot after sign-in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Client } from "@sdxc/flags";
import type { I18n } from "@sdxc/i18n";
import type { RemixNode } from "remix/component";
import type { Renderer } from "remix/middleware/render";

import { redirect } from "@sdxc/http/response";
import { UnprocessableEntity } from "@sdxc/http/status-code";
import { currentLog } from "@sdxc/logger";
import { parsePageParams } from "@sdxc/pagination";
import { isFailure } from "@sdxc/result";
import { waitUntil } from "cloudflare:workers";
import * as s from "remix/data-schema";
import * as f from "remix/data-schema/form-data";
import { createController } from "remix/router";

import type { QueueView } from "~/app/http/controllers/queue-view";
import type { UserStore } from "~/app/models/user-store";
import type { ReadingQueue as ReadingQueueView } from "~/resources/views/reading/queue";

import { chrome, forgetRailFeeds } from "~/app/http/controllers/chrome";
import { FAILED_PARAM, FRESH_PARAM, SWEPT_PARAM } from "~/app/http/controllers/feeds/refresh-all";
import { placePage } from "~/app/http/controllers/list-paging";
import {
	FOLLOW_AGAIN_PARAM,
	queueUrl,
	UNFOLLOWED_PARAM,
	queueViewOf,
	readQueueView,
	SHOW_PARAM,
} from "~/app/http/controllers/queue-view";
import { MARKED_PARAM } from "~/app/http/controllers/read-all";
import { SAVED_PARAM } from "~/app/http/controllers/searches/save";
import {
	keepingLinkParameters,
	timelineCopy,
	timelineEntries,
} from "~/app/http/controllers/timeline-entries";
import { isFrameRequest } from "~/app/http/frames";
import { getViewer } from "~/app/http/middleware/auth";
import requireUser from "~/app/http/middleware/require-user";
import { features } from "~/app/initializers/flags";
import { userStore } from "~/app/models/user-store";
import { offers } from "~/app/services/support/visited-viewer";
import { SEARCH_NAME_LENGTH } from "~/database/schema";
import AppLayout, { SEARCH_PARAM } from "~/resources/layouts/app";
import ReadingQueue, {
	FollowFeedForm,
	QueueActions,
	queueHeading,
	queueTabs,
	SearchedNote,
	unfollowToast,
} from "~/resources/views/reading/queue";
import StalePlace from "~/resources/views/reading/stale-place";
import Timeline from "~/resources/views/timeline";
import routes from "~/routes/web";

/**
 * How many posts one page of the queue holds. The reader walks the queue a page at a time
 * and, wherever their browser runs the enhancement below, the next page arrives under them
 * as they scroll — so a page is sized to arrive rather than to be complete.
 */
const PAGE_SIZE = 25;

/**
 * The page a refused search is drawn with: no posts and nowhere to page to, since the words
 * chose nothing.
 */
const REFUSED_PAGE: UserStore.TimelineResult = {
	ok: true,
	items: [],
	feeds: [],
	cursors: { next: null, prev: null },
	search: null,
};

/**
 * The sentence a saved-search action is reported with, or `null` for an ordinary visit.
 * Keeping a query and forgetting one both end on the queue, which is the one surface that
 * renders the list a saved search is a narrowing of.
 *
 * @param intl - The request's dictionary.
 * @param params - The query the page was asked for with.
 */
function savedSearchNote(intl: I18n, params: URLSearchParams): ReadingQueueView.Note | null {
	let outcome = params.get(SAVED_PARAM);
	if (outcome === null) return null;

	if (outcome === "saved") return { message: intl.t("searches.saved"), color: "success" };
	if (outcome === "forgotten") {
		return { message: intl.t("searches.forgotten"), color: "success" };
	}

	let refusals: Record<string, string> = {
		"invalid-name": intl.t("searches.error.invalidName", { length: SEARCH_NAME_LENGTH }),
		"invalid-query": intl.t("searches.error.invalidQuery"),
		"duplicate-name": intl.t("searches.error.duplicateName"),
		"not-found": intl.t("searches.error.notFound"),
		full: intl.t("searches.error.full"),
	};

	let message = refusals[outcome];
	return message === undefined ? null : { message, color: "warning" };
}

/**
 * One count off a redirect, or `null` for a parameter that is absent or is something other
 * than a count, so a URL arrived at by hand reports nothing rather than a number read out
 * of it.
 *
 * @param params - The query the page was asked for with.
 * @param name - The parameter holding the count.
 */
function reportedCount(params: URLSearchParams, name: string): number | null {
	let raw = params.get(name);
	if (raw === null || !/^\d+$/.test(raw)) return null;
	return Number.parseInt(raw, 10);
}

/**
 * The copy and tone for the outcome a mark-everything-read redirect carries, or `null`
 * when this is an ordinary visit.
 *
 * @param intl - The request's dictionary.
 * @param params - The query the page was asked for with.
 */
function markNote(intl: I18n, params: URLSearchParams): ReadingQueueView.Note | null {
	let count = reportedCount(params, MARKED_PARAM);
	if (count === null) return null;

	if (count === 0) return { message: intl.t("timeline.nothingToMark"), color: "neutral" };
	return { message: intl.t("timeline.markedRead", { count }), color: "success" };
}

/**
 * The copy and tone for the outcome a check-every-feed redirect carries, or `null` when
 * this is an ordinary visit. The sentences read in the order a reader asks the questions
 * in: how many were reached, what came back, and what did not answer.
 *
 * @param intl - The request's dictionary.
 * @param params - The query the page was asked for with.
 */
function checkAllNote(intl: I18n, params: URLSearchParams): ReadingQueueView.Note | null {
	let swept = reportedCount(params, SWEPT_PARAM);
	if (swept === null) return null;

	let fresh = reportedCount(params, FRESH_PARAM) ?? 0;
	let failed = reportedCount(params, FAILED_PARAM) ?? 0;

	let sentences = [
		intl.t("feeds.checkAll.done", { count: swept }),
		fresh > 0
			? intl.t("feeds.checkAll.newPosts", { count: fresh })
			: intl.t("feeds.checkAll.nothingNew"),
	];

	if (failed > 0) sentences.push(intl.t("feeds.checkAll.failed", { count: failed }));

	return { message: sentences.join(" "), color: failed > 0 ? "warning" : "success" };
}

export namespace QueuePage {
	/**
	 * What the page needs off the request. Narrower than the full `RequestContext` so the
	 * follow action, which renders this page from its own handler, hands over exactly the
	 * document assets, renderer, dictionary, language and query the page reads.
	 */
	export interface Context {
		assets: DocumentAssets;
		render: Renderer<RemixNode>;
		intl: I18n;
		locale: string;
		/** What the list is allowed to do, which the request's own client answers. */
		flags: Client;
		/** The URL asked for, whose query carries what a completed action has to report. */
		url: URL;
		/**
		 * The request itself, which says whether a whole page was asked for or the fragment
		 * continuing one already on screen.
		 */
		request: Request;
	}
}

/**
 * Renders the reading queue: the chrome, the header's controls, and one page of the posts
 * the narrowing asks for.
 *
 * @param ctx - The request's renderer, dictionary, language and query.
 * @param view - How the queue is narrowed, which the header's controls all carry.
 * @param cursor - The page of the queue to show, or `null` for the newest.
 * @param submission - The refusal to report, and the address to put back in the field.
 * @param init - Response status and headers; omit for the plain `200` the queue is served with.
 * @example return renderReadingQueue(ctx, view, null, { error: null, value: null });
 */
export async function renderReadingQueue(
	ctx: QueuePage.Context,
	view: QueueView,
	cursor: string | null,
	submission: FollowFeedForm.Submission,
	init?: ResponseInit,
) {
	let viewer = getViewer();
	if (!viewer) throw new Error("requireUser must run before this page renders");

	let store = userStore(viewer.id);

	/**
	 * A frame is continuing a queue already on screen, which is paging rather than opening:
	 * it reads the page and checks nothing. The list fetches a page per screenful, and a
	 * freshness check on each would cost a round trip a reader never sees the result of.
	 */
	let isFrame = isFrameRequest(ctx.request);

	let freshness: UserStore.Freshness | null = null;
	let page: UserStore.TimelineResult;

	/**
	 * The feeds the reader never wants to miss, asked for as their own bounded question and
	 * drawn above the queue. A frame is continuing a queue already on screen, and the strip
	 * is already in the document that frame is written into.
	 */
	let pinned = isFrame || !offers("feeds:read") ? [] : await store.pinnedStrip();

	/**
	 * A support visitor's look at the queue reads the page and stops there: opening it as the
	 * reader does would count as them coming back, and start bringing in posts they have not
	 * asked for.
	 */
	if (isFrame || viewer.visit) {
		page = await store.readingQueue({
			cursor,
			readState: view.readState,
			query: view.query,
			feedId: view.feedId,
			limit: PAGE_SIZE,
		});
	} else {
		let opened = await store.openReader({
			cursor,
			readState: view.readState,
			query: view.query,
			feedId: view.feedId,
			limit: PAGE_SIZE,
		});

		page = opened.timeline;
		freshness = opened.freshness;

		/**
		 * Behind the response rather than in front of it. The page below is already read, and
		 * the posts this brings in reach the reader through the frames that refetch as they
		 * move — so nothing here is waited on, and a reader missing two hundred feeds is not
		 */
		if (freshness.count > 0) waitUntil(store.synchronize(freshness.stale));
	}

	/**
	 * A cursor the store no longer decodes leaves the reader holding a place that is gone,
	 * so the newest page is shown with a note saying where they landed. The second read is a
	 * read alone: what is waiting was answered by the first, whichever page it came back with.
	 */
	let isStaleCursor = !page.ok && page.reason === "bad-cursor";
	if (isStaleCursor) {
		page = await store.readingQueue({
			cursor: null,
			readState: view.readState,
			query: view.query,
			feedId: view.feedId,
			limit: PAGE_SIZE,
		});
	}

	/**
	 * Words no search can run narrow the queue to nothing, so the page answers with an empty
	 * list whose note says what a search takes, rather than with posts the words never chose.
	 */
	let isRefusedQuery = !page.ok && page.reason === "bad-query";
	if (isRefusedQuery) page = REFUSED_PAGE;

	if (!page.ok) throw new Error("The first page of a timeline decodes without a cursor");

	/** The queue gathers every feed, so a row names the one its post came from. */
	let entries = timelineEntries(
		ctx,
		page.items,
		new Map(page.feeds.map((feed) => [feed.id, feed.title])),
		false,
		keepingLinkParameters(page.feeds),
	);

	/**
	 * An empty queue reads one way for somebody following nothing, who is invited to start,
	 * and another for somebody whose feeds hold no post the narrowing asks for.
	 */
	let hasFeeds = entries.length === 0 ? (await store.countFeeds()) > 0 : true;

	let hasQuery = view.query.trim().length > 0;

	/**
	 * The queries this reader kept, asked for only where the answer is used: the header
	 * offers to keep the one being read, and offers to forget it where it is already kept.
	 * A frame continues a queue whose header is already on screen.
	 */
	let changesPosts = offers("posts:write");
	let changesFeeds = offers("feeds:write");
	let kept = hasQuery && !isFrame && changesPosts ? await store.listSearches() : [];

	let keptHere =
		kept.find(
			(search) =>
				search.query.trim() === view.query.trim() &&
				search.readState === view.readState &&
				search.feedId === view.feedId,
		) ?? null;

	/** The narrowing alone, which is where the newest page of it lives. */
	let here = queueUrl(view);

	/**
	 * Where this page sits in the queue and what the ways off both ends of it are. The
	 * narrowing rides in every one of those addresses, so choosing a filter and then
	 * scrolling never drops it.
	 */
	let place = placePage({
		address: (at, extra) => queueUrl(view, at, extra),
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
	 * A frame asked for the piece that continues a queue already on screen, so it is
	 * answered with that piece: the rows, numbered on from where the page above stopped,
	 * and whatever carries the reader on from the end of them.
	 */
	if (isFrame) {
		return ctx.render(
			isStaleCursor ? (
				/**
				 * The cursor the page above minted no longer decodes, so the list stops here and
				 * says so rather than starting again from the newest page underneath itself.
				 */
				<StalePlace intl={ctx.intl} href={here} />
			) : (
				<>
					<Timeline
						entries={entries}
						copy={timelineCopy(ctx.intl)}
						saving={saving}
						{...placement}
					/>
					<SearchedNote
						intl={ctx.intl}
						locale={ctx.locale}
						span={page.search}
						next={placement.cursors.next}
					/>
				</>
			),
			init,
		);
	}

	/**
	 * The chrome is drawn for the queue as it is narrowed rather than for the address this
	 * request arrived at, so a refused follow — which posts to the subscriptions — still
	 * marks the queue as the place being read and puts the search back in the box.
	 */
	let chromeProps = await chrome({
		flags: ctx.flags,
		intl: ctx.intl,
		locale: ctx.locale,
		url: new URL(here, ctx.url),
		request: ctx.request,
	});

	/**
	 * One action redirects here at a time, each carrying its own parameters and no other, so
	 * the page has one outcome to report and one line to report it in. A URL arriving with
	 * both was assembled by hand, and the marking is the one that moved posts, so it speaks.
	 */
	let outcome =
		markNote(ctx.intl, ctx.url.searchParams) ??
		checkAllNote(ctx.intl, ctx.url.searchParams) ??
		savedSearchNote(ctx.intl, ctx.url.searchParams);

	/**
	 * What the reader has not got yet, which is news about the queue rather than the outcome
	 * of anything they pressed, so it stands on its own line and keeps the page's own tone.
	 */
	let waiting =
		freshness && freshness.count > 0
			? ctx.intl.t("reading.waiting", { count: freshness.count })
			: null;

	let notes: ReadingQueueView.Note[] = [];
	if (outcome) notes.push(outcome);
	if (waiting) notes.push({ message: waiting, color: "neutral" });

	let heading = queueHeading(ctx.intl, view);

	return ctx.render(
		<AppLayout
			assets={ctx.assets}
			documentTitle={heading}
			heading={heading}
			toasts={unfollowToast(
				ctx.intl,
				ctx.url.searchParams.get(UNFOLLOWED_PARAM),
				ctx.url.searchParams.get(FOLLOW_AGAIN_PARAM),
			)}
			tabs={queueTabs(ctx.intl, view)}
			tabsLabel={ctx.intl.t("reading.filter.label")}
			actions={
				<QueueActions
					intl={ctx.intl}
					view={view}
					hasPosts={entries.length > 0}
					changesFeeds={changesFeeds}
					changesPosts={changesPosts}
					isRefused={isRefusedQuery}
					keptId={keptHere?.id ?? null}
				/>
			}
			/** Following another feed is what the queue grows by, so it is the page's one primary action. */
			primaryAction={
				changesFeeds && <FollowFeedForm intl={ctx.intl} view={view} submission={submission} />
			}
			locale={ctx.locale}
			{...chromeProps}
		>
			<ReadingQueue
				intl={ctx.intl}
				locale={ctx.locale}
				view={view}
				entries={entries}
				placement={placement}
				saving={saving}
				changesPosts={changesPosts}
				hasFeeds={hasFeeds}
				isRefused={isRefusedQuery}
				isStale={isStaleCursor}
				error={submission.error}
				notes={notes}
				pinned={pinned}
				span={page.search}
			/>
		</AppLayout>,
		init,
	);
}

/**
 * The submitted form: the address, and the narrowing the queue this was sent from is
 * reading under. An absent or non-text field reads as the empty string, which the store
 * refuses as an address exactly as it refuses a reader's typo, so one branch answers both,
 */
const FollowForm = f.object({
	url: f.field(s.defaulted(s.string(), "")),
	[SEARCH_PARAM]: f.field(s.defaulted(s.string(), "")),
	[SHOW_PARAM]: f.field(s.defaulted(s.string(), "")),
});

/** The `feeds.follow.error.*` key explaining each way the store can refuse an address. */
const FOLLOW_ERROR_KEYS = {
	"invalid-url": "feeds.follow.error.invalidUrl",
	"not-found": "feeds.follow.error.notFound",
	unreachable: "feeds.follow.error.unreachable",
	"already-following": "feeds.follow.error.alreadyFollowing",
} as const satisfies Record<Exclude<UserStore.FollowFailure, "over-limit">, string>;

/**
 * The sentence a refusal is reported with. A feed cap is the one refusal whose sentence
 * carries numbers, because the way out of it is the reader's and it is a count: unfollow
 * this many, or move up a tier.
 *
 * @param ctx - The request's dictionary.
 * @param refused - What the store refused, and why.
 */
function followError(
	ctx: Pick<QueuePage.Context, "intl">,
	refused: UserStore.FollowResult & { ok: false },
): string {
	if (refused.reason !== "over-limit") return ctx.intl.t(FOLLOW_ERROR_KEYS[refused.reason]);

	return ctx.intl.t("feeds.follow.error.overLimit", { count: refused.limit.allowed });
}

/**
 * The scheme somebody's address carries, or what it has instead of one.
 *
 * @param input - The address as it was submitted.
 */
function schemeOf(input: string): string {
	let trimmed = input.trim();
	if (trimmed.length === 0) return "empty";

	return /^([a-z][\d+.a-z-]*):/i.exec(trimmed)?.[1]?.toLowerCase() ?? "none";
}

export default createController(routes.reading, {
	middleware: [requireUser],
	actions: {
		/** GET /reading — every post, narrowed by whatever the header's controls are set to. */
		async index(ctx) {
			/**
			 * A malformed paging parameter falls back to the newest page, which is what this
			 * URL shows without one, rather than to an error page the reader can do nothing
			 * about.
			 */
			let params = parsePageParams(ctx.url.searchParams);
			let cursor = isFailure(params) ? null : params.data.cursor;

			return await renderReadingQueue(ctx, readQueueView(ctx.url.searchParams), cursor, {
				error: null,
				value: null,
			});
		},

		/**
		 * POST /reading — follows whatever feed an address leads to. It is posted to the
		 * queue's own address rather than to the subscriptions, because the queue is what
		 * answers it: a refused address comes back on this page, and the address a reader is
		 */
		async action(ctx) {
			let viewer = getViewer();
			if (!viewer) throw new Error("requireUser must run before this handler");

			let store = userStore(viewer.id);
			let submitted = s.parseSafe(FollowForm, ctx.formData);

			let url = submitted.success ? submitted.value.url : "";

			/**
			 * Rebuilt from the two fields rather than from a whole address somebody submitted, so
			 * what comes back is a queue of this app's and never wherever a posted URL pointed.
			 */
			let view = queueViewOf(
				submitted.success ? (submitted.value[SEARCH_PARAM] ?? "") : "",
				submitted.success ? (submitted.value[SHOW_PARAM] ?? "") : "",
			);

			/**
			 * A submission carrying no address at all is not a reader's typo, and must not be
			 * answered as one. The field refuses an empty value before the browser sends it, so
			 * nobody can submit one on purpose: what arrives this way is a request replayed
			 */
			if (url.trim().length === 0) {
				currentLog()?.set({ "follow.refused": "empty-submission" });

				return redirect(queueUrl(view), { status: redirect.Status.SeeOther });
			}

			let followed = await store.followFeed(url);

			if (followed.ok) {
				/** The sidebar lists this feed now. */
				await forgetRailFeeds(viewer.id);

				return redirect(queueUrl(view), { status: redirect.Status.SeeOther });
			}

			/**
			 * What was refused and why, recorded where a refusal a reader reports can be read
			 * back. The scheme is the field that decides the commonest one, and it is the part of
			 * an address that says nothing about what somebody reads.
			 */
			currentLog()?.set({
				"follow.refused": followed.reason,
				"follow.scheme": schemeOf(url),
				"follow.length": url.length,
			});

			/**
			 * The queue comes back carrying the refusal and the address that earned it, so the
			 * reader reads why, corrects what they typed, and keeps the posts they were reading
			 * under them.
			 */
			return renderReadingQueue(
				ctx,
				view,
				null,
				{ error: followError(ctx, followed), value: url },
				UnprocessableEntity,
			);
		},
	},
});
