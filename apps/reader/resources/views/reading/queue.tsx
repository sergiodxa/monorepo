/**
 * The reading queue as a page draws it: the controls in its header, the form that follows
 * another feed, the feeds the reader pinned, and the posts themselves with whatever the last
 * action has to report above them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Toast } from "@sdxc/ui/app/toast";
import type { Handle } from "remix/component";

import { BookmarkIcon, CheckCheckIcon, RefreshCwIcon } from "@sdxc/icons";
import { iife } from "@sdxc/iife";
import { DEFAULT_MAX_QUERY_LENGTH, DEFAULT_MAX_QUERY_TERMS } from "@sdxc/search/query";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { boxSizing, flex, flexWrap, gap, grow, items, vstack } from "@sdxc/u/layout";
import { bs, is, maxIs, minIs, p } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { font, text, textDecoration, truncate, weight } from "@sdxc/u/typography";
import { Alert, Button, Confirm, HeadingScope } from "@sdxc/ui";
import { Empty } from "@sdxc/ui/app";
import { TOAST_UNDO_DURATION } from "@sdxc/ui/app/toast";
import { attrs } from "remix/component";

import type { ListPaging } from "~/app/http/controllers/list-paging";
import type { QueueView } from "~/app/http/controllers/queue-view";
import type { UserStore } from "~/app/models/user-store";
import type { Timeline as TimelineView } from "~/resources/views/timeline";

import { QueueFields, queueUrl } from "~/app/http/controllers/queue-view";
import { exactDate, timelineCopy } from "~/app/http/controllers/timeline-entries";
import { SEARCH_NAME_FIELD } from "~/app/http/fields";
import { SEARCH_NAME_LENGTH } from "~/database/schema";
import { ActionLabel, BAND_FIELD_HEIGHT, pageNote } from "~/resources/layouts/app";
import StalePlace from "~/resources/views/reading/stale-place";
import Timeline from "~/resources/views/timeline";
import routes from "~/routes/web";

/** The filters offered, in the order their links are read. */
const READ_STATES: UserStore.ReadState[] = ["all", "unread", "read"];

/** The `id` the mark-everything-read prompt answers to, which its trigger names in `commandfor`. */
const MARK_ALL_PROMPT_ID = "mark-all-read";

/** The `id` the follow form answers to, tying its field and its refusal to one submission. */
const FOLLOW_FORM_ID = "follow-feed";

/** Ties the follow field to the note a refusal is reported in, and to the label naming it. */
const FOLLOW_FIELD_ID = "follow-feed-url";

/** Ties the saved-search name field to the label naming it, which is drawn for listeners. */
const SAVE_SEARCH_FIELD_ID = "save-search-name";

/** The `id` the refusal's own note answers to, which the field points at while it stands. */
const FOLLOW_ERROR_ID = "follow-feed-error";

/** Edge of the marks the header's own controls are drawn with, sized to the words beside them. */
const ACTION_ICON_SIZE = 16;

/**
 * Width the follow field will not be squeezed past. It is the last thing on the row and so
 * the first a flexible row would take width from, and a field two centimetres wide is one
 * nobody can read an address in; below this the row wraps and gives it a line of its own.
 */
const FOLLOW_FIELD_FLOOR = "12rem";

/** Width it stops growing at, since an address needs no more of a wide window than this. */
const FOLLOW_FIELD_CAP = "20rem";

/** Width a pinned feed's card will not be squeezed past before the strip wraps. */
const PINNED_CARD_FLOOR = "14rem";

/** Width it stops growing at, so three titles never run the width of a wide window. */
const PINNED_CARD_CAP = "22rem";

/**
 * What an empty queue has to say, which is a different sentence under each way of
 * narrowing it. A reader is told what came back empty rather than that something did: the
 * words they searched for, the state they filtered to, or the queue itself.
 *
 * @param intl - The request's dictionary.
 * @param view - How the queue was narrowed and came back without a post.
 */
function emptyCopy(intl: I18n, view: QueueView) {
	if (view.query.trim().length > 0) {
		if (view.readState === "unread") {
			return {
				title: intl.t("reading.found.unread.title"),
				description: intl.t("reading.found.unread.description"),
			};
		}

		if (view.readState === "read") {
			return {
				title: intl.t("reading.found.read.title"),
				description: intl.t("reading.found.read.description"),
			};
		}

		return {
			title: intl.t("reading.found.all.title"),
			description: intl.t("reading.found.all.description"),
		};
	}

	if (view.readState === "unread") {
		return {
			title: intl.t("reading.empty.unread.title"),
			description: intl.t("reading.empty.unread.description"),
		};
	}

	if (view.readState === "read") {
		return {
			title: intl.t("reading.empty.read.title"),
			description: intl.t("reading.empty.read.description"),
		};
	}

	return {
		title: intl.t("reading.empty.all.title"),
		description: intl.t("reading.empty.all.description"),
	};
}

/**
 * What a refused search has to say: the limits a search holds its words to, since the words
 * are what the reader changes next.
 *
 * @param intl - The request's dictionary.
 */
function refusedCopy(intl: I18n) {
	return {
		title: intl.t("reading.refused.title"),
		description: intl.t("reading.refused.description", {
			terms: DEFAULT_MAX_QUERY_TERMS,
			length: DEFAULT_MAX_QUERY_LENGTH,
		}),
	};
}

/**
 * What a search page looked at, said under the list. A bounded search that shows nothing
 * has to name the span it covered, because the confusing failure is the one where the post
 * exists and the search was never allowed to reach it.
 *
 * @param intl - The request's dictionary.
 * @param locale - The request's language, which words and orders the date.
 * @param span - How far the page reached, and what stopped it there.
 */
function searchedCopy(intl: I18n, locale: string, span: UserStore.SearchSpan): string {
	let date = exactDate(span.reachedAt, locale);

	if (span.stoppedAt === "archive") return intl.t("reading.searched.archive", { date });

	if (span.stoppedAt === "window") {
		return intl.t("reading.searched.window", { date, days: span.windowDays ?? 0 });
	}

	return intl.t("reading.searched.step", { date });
}

/** The word one filter's link is read as. */
function filterLabel(intl: I18n, readState: UserStore.ReadState): string {
	if (readState === "unread") return intl.t("reading.filter.unread");
	if (readState === "read") return intl.t("reading.filter.read");
	return intl.t("reading.filter.all");
}

/**
 * The read states as the header's tabs, each one the queue's own address with the words
 * carried across.
 *
 * @param intl - The request's dictionary.
 * @param view - How the queue is narrowed, whose state is the tab marked current.
 */
export function queueTabs(intl: I18n, view: QueueView) {
	return READ_STATES.map((state) => ({
		href: queueUrl({ ...view, readState: state }),
		label: filterLabel(intl, state),
		current: state === view.readState,
	}));
}

/**
 * The page's own name, which is the words searched for once there are any.
 *
 * @param intl - The request's dictionary.
 * @param view - How the queue is narrowed.
 */
export function queueHeading(intl: I18n, view: QueueView): string {
	if (view.query.trim().length === 0) return intl.t("reading.heading");
	return intl.t("reading.headingFor", { query: view.query });
}

/**
 * The toast an unfollow is reported with: the feed's name in the past tense, and a Follow
 * again that posts its address back to the follow form. Following again brings the
 * subscription back, with its posts returning as unread.
 *
 * @param intl - The request's dictionary.
 * @param title - The feed just unfollowed, or `null` for an ordinary visit, which has none.
 * @param address - Where the feed is followed again at.
 */
export function unfollowToast(
	intl: I18n,
	title: string | null,
	address: string | null,
): Toast.Flash[] {
	if (!title) return [];

	return [
		{
			id: `unfollowed-${title}`,
			color: "neutral",
			title: intl.t("feeds.unfollow.done", { title }),
			duration: TOAST_UNDO_DURATION,
			action: address
				? {
						label: intl.t("feeds.unfollow.followAgain"),
						form: { action: routes.reading.action.href(), fields: { url: address } },
					}
				: undefined,
		},
	];
}

namespace QueueActions {
	export interface Props {
		intl: I18n;
		/** How the queue is narrowed, which every form here carries back. */
		view: QueueView;
		/** Whether the page holds a post, which is when there is something to mark read. */
		hasPosts: boolean;
		/** Whether whoever is here may fetch the feeds again. */
		changesFeeds: boolean;
		/** Whether whoever is here may mark posts and keep searches. */
		changesPosts: boolean;
		/** Whether the words are ones no search can run, which leaves nothing to keep. */
		isRefused: boolean;
		/** The saved search this narrowing already is, or `null` for one not kept. */
		keptId: string | null;
	}
}

/**
 * The controls on the queue's own line, acting on what the heading names: check every feed,
 * mark everything read, and keep or forget the search being read.
 */
export function QueueActions(handle: Handle<QueueActions.Props>) {
	return () => {
		let { changesFeeds, changesPosts, hasPosts, intl, isRefused, keptId, view } = handle.props;
		let hasQuery = view.query.trim().length > 0;

		return (
			<>
				{/**
				 * A `POST` rather than a link: a sweep retrieves every origin the reader follows,
				 * and a prefetcher or a mail scanner walks links of its own accord.
				 */}
				{changesFeeds && (
					<form method="post" action={routes.feeds.refreshAll.href()}>
						<QueueFields query={view.query} readState={view.readState} feedId={view.feedId} />

						<Button
							type="submit"
							color="neutral"
							variant="ghost"
							size="sm"
							aria-label={intl.t("feeds.checkAll.submit")}
							title={intl.t("feeds.checkAll.submit")}
						>
							{/** The arrows a page is fetched again with, which is what this asks for. */}
							<RefreshCwIcon size={ACTION_ICON_SIZE} />
							<ActionLabel>{intl.t("feeds.checkAll.submit")}</ActionLabel>
						</Button>
					</form>
				)}

				{hasPosts && changesPosts && (
					<Button
						/**
						 * The app's own colour rather than the warning one: a sweep takes nothing away.
						 * Every post it touches is still here and the read filter beside this is where
						 * they are found, so the red is left for unfollowing, which does delete what it
						 */
						commandfor={MARK_ALL_PROMPT_ID}
						command="show-modal"
						color="brand"
						variant="ghost"
						size="sm"
						aria-label={intl.t("timeline.markAllRead.submit")}
						title={intl.t("timeline.markAllRead.submit")}
					>
						{/**
						 * A second tick for the second reach: a row's own mark ticks one post and
						 * this ticks every post the queue holds.
						 */}
						<CheckCheckIcon size={ACTION_ICON_SIZE} />
						<ActionLabel>{intl.t("timeline.markAllRead.submit")}</ActionLabel>
					</Button>
				)}

				{/**
				 * Keeping the query being read, or letting go of one already kept. It is offered
				 * only where there is a query to keep, and it posts the narrowing as fields rather
				 * than the address, so what is kept is a queue of this app's.
				 */}
				{hasQuery &&
					changesPosts &&
					!isRefused &&
					(keptId === null ? (
						<form
							method="post"
							action={routes.searches.create.href()}
							mix={[attrs({ "data-rmx-document": "" }), flex(), items("center"), gap(2)]}
						>
							<QueueFields query={view.query} readState={view.readState} feedId={view.feedId} />

							<label htmlFor={SAVE_SEARCH_FIELD_ID} mix={[visuallyHidden()]}>
								{intl.t("searches.nameLabel")}
							</label>

							<input
								id={SAVE_SEARCH_FIELD_ID}
								type="text"
								name={SEARCH_NAME_FIELD}
								required
								maxLength={SEARCH_NAME_LENGTH}
								placeholder={intl.t("searches.namePlaceholder")}
								mix={[
									minIs(0),
									bs(BAND_FIELD_HEIGHT),
									boxSizing("border-box"),
									p(0, 3),
									rounded("lg"),
									border({ color: "neutral.border", width: 1 }),
									bg("neutral.bg"),
									fg("neutral.emphasis"),
									raw({ font: "inherit", fontSize: "0.875rem" }),
								]}
							/>

							<Button
								type="submit"
								color="neutral"
								variant="ghost"
								size="sm"
								aria-label={intl.t("searches.save")}
								title={intl.t("searches.save")}
							>
								<BookmarkIcon size={ACTION_ICON_SIZE} />
								<ActionLabel>{intl.t("searches.save")}</ActionLabel>
							</Button>
						</form>
					) : (
						/**
						 * A browser form sends `GET` and `POST` alone, so the declared `DELETE` rides
						 * in `_method` and `methodOverride()` reads it back out.
						 */
						<form
							method="post"
							action={routes.searches.delete.href({ searchId: keptId })}
							mix={[attrs({ "data-rmx-document": "" })]}
						>
							<input type="hidden" name="_method" value="DELETE" />

							<Button
								type="submit"
								color="neutral"
								variant="ghost"
								size="sm"
								aria-label={intl.t("searches.forget")}
								title={intl.t("searches.forget")}
							>
								<BookmarkIcon size={ACTION_ICON_SIZE} />
								<ActionLabel>{intl.t("searches.forget")}</ActionLabel>
							</Button>
						</form>
					))}
			</>
		);
	};
}

export namespace FollowFeedForm {
	/** What the form has to say when the page is rendered. */
	export interface Submission {
		/** The translated refusal reported above the list, or `null` for a fresh form. */
		error: string | null;
		/** The submitted address, put back so a typo is corrected rather than retyped. */
		value: string | null;
	}

	export interface Props {
		intl: I18n;
		view: QueueView;
		submission: Submission;
	}
}

/**
 * The field that follows another feed. The return key sends it, the way the search box is
 * sent, and a refusal is reported by {@link ReadingQueue} above the list.
 */
export function FollowFeedForm(handle: Handle<FollowFeedForm.Props>) {
	return () => {
		let { intl, submission, view } = handle.props;

		return (
			<form
				id={FOLLOW_FORM_ID}
				method="post"
				action={routes.reading.action.href()}
				/**
				 * Submitted by the browser itself rather than fetched and patched in. Following
				 * changes the sidebar, the queue and what the field should say next, so there is
				 * no part of this page worth preserving across it — and the browser's own
				 */
				mix={[
					attrs({ "data-rmx-document": "" }),
					flex(),
					items("center"),
					grow(),
					minIs(FOLLOW_FIELD_FLOOR),
					maxIs(FOLLOW_FIELD_CAP),
				]}
			>
				<QueueFields query={view.query} readState={view.readState} feedId={view.feedId} />

				<label htmlFor={FOLLOW_FIELD_ID} mix={[visuallyHidden()]}>
					{intl.t("feeds.follow.label")}
				</label>

				<input
					id={FOLLOW_FIELD_ID}
					type="url"
					name="url"
					required
					autoComplete="url"
					placeholder={intl.t("feeds.follow.placeholder")}
					defaultValue={submission.value ?? undefined}
					aria-invalid={submission.error === null ? undefined : "true"}
					aria-describedby={submission.error === null ? undefined : FOLLOW_ERROR_ID}
					mix={[
						is("full"),
						minIs(0),
						/** The height the app's top band is measured from, so it stands in it. */
						bs(BAND_FIELD_HEIGHT),
						boxSizing("border-box"),
						p(0, 3),
						rounded("lg"),
						border({ color: "neutral.border", width: 1 }),
						bg("neutral.bg"),
						fg("neutral.emphasis"),
						raw({ font: "inherit", fontSize: "0.875rem" }),
					]}
				/>
			</form>
		);
	};
}

namespace SearchedNote {
	export interface Props {
		intl: I18n;
		locale: string;
		/** How far the page's search reached, or `null` for a page that searched nothing. */
		span: UserStore.SearchSpan | null;
		/** Where the search goes on from, or `null` for one with nothing past it. */
		next: string | null;
	}
}

/**
 * The span a search covered, and the way on from it where there is one. A step returns an
 * uneven page, so naming the span keeps a short one from reading as the end of the archive.
 */
export function SearchedNote(handle: Handle<SearchedNote.Props>) {
	return () => {
		let { intl, locale, next, span } = handle.props;
		if (!span) return null;

		return (
			<p mix={[text("sm"), fg("neutral.muted")]}>
				{searchedCopy(intl, locale, span)}{" "}
				{span.stoppedAt === "step" && next !== null && (
					<a href={next} mix={[fg("brand")]}>
						{intl.t("reading.searched.continue")}
					</a>
				)}
			</p>
		);
	};
}

namespace PinnedFeeds {
	export interface Props {
		intl: I18n;
		pinned: UserStore.PinnedFeed[];
	}
}

/**
 * The feeds the reader pinned, each with the newest few posts of it they have not read. It is
 * a card per feed rather than one list, so a busy pin leaves a quiet one in view.
 */
function PinnedFeeds(handle: Handle<PinnedFeeds.Props>) {
	return () => {
		let { intl, pinned } = handle.props;
		if (pinned.length === 0) return null;

		return (
			<section aria-label={intl.t("feeds.pin.label")} mix={[flex(), flexWrap(), gap(4)]}>
				{pinned.map((entry) => (
					<article
						key={entry.feed.id}
						mix={[
							vstack({ gap: 2 }),
							grow(),
							minIs(PINNED_CARD_FLOOR),
							maxIs(PINNED_CARD_CAP),
							p(4),
							rounded("xl"),
							border({ color: "neutral.border", width: 1 }),
							bg("neutral.tint"),
						]}
					>
						<h2 mix={[text("xs"), weight("medium")]}>
							<a
								href={routes.feed.href({ feed: entry.feed.id })}
								mix={[fg("neutral.muted"), textDecoration("none"), hover(fg("neutral.emphasis"))]}
							>
								{entry.feed.title}
							</a>
						</h2>

						{entry.items.length > 0 ? (
							<ul mix={[vstack({ gap: 1.5 }), p(0), text("sm")]}>
								{entry.items.map((item) => (
									<li key={item.id} mix={[truncate()]}>
										<a
											href={item.url ?? routes.feed.href({ feed: entry.feed.id })}
											mix={[
												fg("neutral.emphasis"),
												font("reading"),
												textDecoration("none"),
												hover(textDecoration("underline")),
											]}
										>
											{item.title}
										</a>
									</li>
								))}
							</ul>
						) : (
							<p mix={[text("xs"), fg("neutral.muted")]}>{intl.t("feeds.pin.caughtUp")}</p>
						)}
					</article>
				))}
			</section>
		);
	};
}

export namespace ReadingQueue {
	/** One line of copy the page says an action's outcome in, and the tone it wears. */
	export interface Note {
		message: string;
		color: "success" | "warning" | "neutral";
	}

	export interface Props {
		intl: I18n;
		locale: string;
		/** How the queue is narrowed. */
		view: QueueView;
		entries: TimelineView.Entry[];
		/** Where this page sits in the queue, and the ways off both ends of it. */
		placement: ListPaging.Placement;
		/** Whether a row carries the mark that keeps a post. */
		saving: boolean;
		/** Whether whoever is here may mark posts read. */
		changesPosts: boolean;
		/** Whether the reader follows anything, which an empty queue reads differently by. */
		hasFeeds: boolean;
		/** Whether the words are ones no search can run, so the list is empty by refusal. */
		isRefused: boolean;
		/** Whether the place asked for is gone, so the newest page is shown instead. */
		isStale: boolean;
		/** What the follow form was refused for, or `null` for a page that refused nothing. */
		error: string | null;
		/** What the last action did, and what is still on its way, in the order they are read. */
		notes: Note[];
		/** The pinned feeds drawn above the queue. */
		pinned: UserStore.PinnedFeed[];
		/** How far a search reached, or `null` for a page that searched nothing. */
		span: UserStore.SearchSpan | null;
	}
}

/** Renders the queue's page under its header: what there is to report, the pins and the posts. */
export default function ReadingQueue(handle: Handle<ReadingQueue.Props>) {
	return () => {
		let {
			changesPosts,
			entries,
			error,
			hasFeeds,
			intl,
			isRefused,
			isStale,
			locale,
			notes,
			pinned,
			placement,
			saving,
			span,
			view,
		} = handle.props;

		let hasQuery = view.query.trim().length > 0;
		let empty = isRefused ? refusedCopy(intl) : emptyCopy(intl, view);

		/** The narrowing alone, which is where the newest page of it lives. */
		let here = queueUrl(view);

		let covered = (
			<SearchedNote intl={intl} locale={locale} span={span} next={placement.cursors.next} />
		);

		/**
		 * Why the list is empty, which picks the empty state's mark: a search that matched
		 * nothing, a queue worked all the way through, or a list of read posts with none in it.
		 */
		let emptyKind = iife((): "no-results" | "cleared" | undefined => {
			if (hasQuery) return "no-results";
			if (view.readState === "read") return undefined;
			return "cleared";
		});

		return (
			<div mix={[vstack({ gap: 6 })]}>
				{/**
				 * The warning the reader reads before the queue goes, kept off the page itself: the
				 * prompt is a native `dialog` the trigger opens through Invoker Commands, so the
				 * sentence costs nothing until it is the thing being decided.
				 */}
				{entries.length > 0 && changesPosts && (
					<HeadingScope level={2}>
						<Confirm id={MARK_ALL_PROMPT_ID} color="brand">
							<Confirm.Form
								action={routes.readAll.href()}
								/**
								 * The sweep is left to the browser to navigate, so the page it answers with
								 * arrives as a new document and this prompt goes with the old one.
								 */
								data-rmx-document=""
							>
								<QueueFields query={view.query} readState={view.readState} feedId={view.feedId} />
								<Confirm.Header>
									<Confirm.Title>{intl.t("timeline.markAllRead.title")}</Confirm.Title>
									<Confirm.Description>
										{intl.t("timeline.markAllRead.confirm")}
									</Confirm.Description>
								</Confirm.Header>
								<Confirm.Footer>
									<Confirm.Cancel>{intl.t("timeline.markAllRead.cancel")}</Confirm.Cancel>
									<Confirm.Action>{intl.t("timeline.markAllRead.submit")}</Confirm.Action>
								</Confirm.Footer>
							</Confirm.Form>
						</Confirm>
					</HeadingScope>
				)}

				{/**
				 * The refusal reports here, above the list, where this surface says what every
				 * other action did. The field it belongs to is one line up in the header with no
				 * room beneath it for a sentence, so the field points at this note by name and
				 */}
				{error && (
					<Alert id={FOLLOW_ERROR_ID} color="danger" mix={pageNote()}>
						<Alert.Description>{error}</Alert.Description>
					</Alert>
				)}

				{notes.map((note) => (
					<Alert key={note.message} color={note.color} mix={pageNote()}>
						<Alert.Description>{note.message}</Alert.Description>
					</Alert>
				))}

				{isStale && <StalePlace intl={intl} href={here} />}

				<PinnedFeeds intl={intl} pinned={pinned} />

				{entries.length > 0 ? (
					<>
						<Timeline entries={entries} copy={timelineCopy(intl)} saving={saving} {...placement} />
						{covered}
					</>
				) : (
					/** Level 2, since the layout's own page heading is the document's only `h1`. */
					<HeadingScope level={2}>
						{hasFeeds ? (
							<Empty kind={emptyKind}>
								<Empty.Title>{empty.title}</Empty.Title>
								<Empty.Description>{empty.description}</Empty.Description>
							</Empty>
						) : (
							<Empty kind="first-run">
								<Empty.Title>{intl.t("reading.noFeeds.title")}</Empty.Title>
								<Empty.Description>{intl.t("reading.noFeeds.description")}</Empty.Description>
							</Empty>
						)}

						{covered}
					</HeadingScope>
				)}
			</div>
		);
	};
}
