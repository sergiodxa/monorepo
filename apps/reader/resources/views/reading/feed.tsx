/**
 * One followed feed as its page draws it: everything that can be done to the feed, in the row
 * beside its name, and under it what the feed says it is, what the last action did and the
 * posts it published.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import {
	CircleCheckIcon,
	EllipsisIcon,
	FolderIcon,
	HourglassIcon,
	LinkIcon,
	BellIcon,
	BellOffIcon,
	PinIcon,
	RefreshCwIcon,
	UnlinkIcon,
} from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { block, boxSizing, flex, gap, items, justify, shrink, vstack } from "@sdxc/u/layout";
import { bs, maxIs, minIs, p, pb } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { text, truncate } from "@sdxc/u/typography";
import { Alert, Badge, Button, Confirm, HeadingScope, LinkButton, Menu, Text } from "@sdxc/ui";
import { Empty } from "@sdxc/ui/app";

import type { ListPaging } from "~/app/http/controllers/list-paging";
import type { UserStore } from "~/app/models/user-store";
import type { Timeline as TimelineView } from "~/resources/views/timeline";

import { timelineCopy } from "~/app/http/controllers/timeline-entries";
import {
	FOLDER_FIELD,
	FOLDER_TITLE_FIELD,
	NOTIFY_FIELD,
	PARAMETERS_FIELD,
	PIN_FIELD,
	VELOCITY_FIELD,
} from "~/app/http/fields";
import { VELOCITIES } from "~/database/schema";
import { ActionLabel, BAND_FIELD_HEIGHT, PAGE_COLUMN, pageNote } from "~/resources/layouts/app";
import StalePlace from "~/resources/views/reading/stale-place";
import Timeline from "~/resources/views/timeline";
import routes from "~/routes/web";

/** Edge of the marks the header's own controls are drawn with, sized to the words beside them. */
const ACTION_ICON_SIZE = 16;

/** Most of a menu row that the value it stands at may take, which leaves its name two lines. */
const CURRENT_VALUE = "7rem";

/**
 * The `id` the unfollow prompt answers to, which its trigger names in `commandfor`. It
 * carries the feed so the value is the page's alone.
 *
 * @param feedId - The feed the prompt would stop following.
 */
function unfollowPromptId(feedId: string): string {
	return `unfollow-${feedId}`;
}

/**
 * The `id` the overflow menu answers to, which its trigger names in `commandfor`, carrying
 * the feed for the reason the prompt's does.
 *
 * @param feedId - The feed whose remaining actions the menu holds.
 */
function moreMenuId(feedId: string): string {
	return `more-${feedId}`;
}

/**
 * The `id` the velocity menu answers to, which its trigger names in `commandfor`, carrying
 * the feed for the reason the prompt's does.
 *
 * @param feedId - The feed whose spans the menu offers.
 */
function velocityMenuId(feedId: string): string {
	return `velocity-${feedId}`;
}

/**
 * The `id` the filing menu answers to, which its trigger names in `commandfor`, carrying
 * the feed for the reason the prompt's does.
 *
 * @param feedId - The feed whose folders the menu offers.
 */
function folderMenuId(feedId: string): string {
	return `folder-${feedId}`;
}

/** The `id` tying the filing menu's own field to the label naming it. */
function folderFieldId(feedId: string): string {
	return `folder-name-${feedId}`;
}

/** Sets the detail of a row's chosen option in the row's own ink, which is made for its fill. */
function chosenDetail() {
	return when('[aria-selected="true"] > &', raw({ color: "inherit" }));
}

/** Keeps the value a row stands at whole on one line, cut short when it is a long name. */
function currentValue() {
	return [truncate(), shrink(0), maxIs(CURRENT_VALUE)];
}

namespace FeedActions {
	export interface Props {
		intl: I18n;
		feed: UserStore.FeedSummary;
		/** The folders the feed could be filed into. */
		folders: UserStore.Folder[];
		/** Whether whoever is here may check the feed and change how it is kept. */
		changes: boolean;
		/** Whether whoever is here may mark its posts read. */
		changesPosts: boolean;
		/** Whether whoever is here may stop following it. */
		leavesFeeds: boolean;
	}
}

/**
 * What can be done to the whole feed, in the row beside its name. Each control is drawn for
 * whoever may use it, which is the reader always and a support visitor as far as they allowed.
 */
export function FeedActions(handle: Handle<FeedActions.Props>) {
	return () => {
		let { changes, changesPosts, feed, folders, intl, leavesFeeds } = handle.props;
		let feedId = feed.id;

		return (
			<>
				{/**
				 * A `POST` rather than a link: checking a feed reaches out to its origin and
				 * writes what came back, which is not something a prefetcher should do by
				 * following a URL.
				 */}
				{changes && (
					<form method="post" action={routes.feeds.refresh.href({ feedId })}>
						<Button
							type="submit"
							color="neutral"
							variant="ghost"
							size="sm"
							aria-label={intl.t("feeds.check.submit")}
							title={intl.t("feeds.check.submit")}
						>
							{/** The arrows a page is fetched again with, which is what this asks for. */}
							<RefreshCwIcon size={ACTION_ICON_SIZE} />
							<ActionLabel>{intl.t("feeds.check.submit")}</ActionLabel>
						</Button>
					</form>
				)}

				{/**
				 * A `POST` rather than a link, for the reason the check is one: a prefetcher or a
				 * mail scanner follows a `GET`, and following this one would take a feed out of a
				 * reader's queue without them asking for it. It submits on the first click.
				 */}
				{changesPosts && (
					<form method="post" action={routes.feeds.read.href({ feedId })}>
						<Button
							type="submit"
							color="neutral"
							variant="ghost"
							size="sm"
							aria-label={intl.t("timeline.markFeedRead")}
							title={intl.t("timeline.markFeedRead")}
						>
							{/** The mark a row wears once it is read, here worn by the whole feed. */}
							<CircleCheckIcon size={ACTION_ICON_SIZE} />
							<ActionLabel>{intl.t("timeline.markFeedRead")}</ActionLabel>
						</Button>
					</form>
				)}

				{/**
				 * Everything else a feed can be told, behind one trigger. Checking it and marking
				 * it read are what a reader reaches for while reading; pinning it, filing it, how
				 * long its posts stay and whether it may interrupt are decided once and then left
				 */}
				{(changes || leavesFeeds) && (
					<>
						<Button
							commandfor={moreMenuId(feedId)}
							command="toggle-popover"
							color="neutral"
							variant="ghost"
							size="sm"
							aria-label={intl.t("feeds.more.legend")}
							title={intl.t("feeds.more.legend")}
						>
							{/**
							 * The three dots a surface of further actions is named by everywhere, and
							 * the whole control: the two beside it say what they do because they do it,
							 * and a word here would only name the place the rest went.
							 */}
							<EllipsisIcon size={ACTION_ICON_SIZE} />
						</Button>

						<Menu id={moreMenuId(feedId)} aria-label={intl.t("feeds.more.legend")}>
							{changes && (
								<>
									{/**
									 * Pinning draws this feed above the queue, where a reader looks before they
									 * start reading. It changes nothing the queue holds: the strip asks its own
									 * bounded question and the queue below keeps every column and predicate it had.
									 */}
									<form method="post" action={routes.feeds.pin.href({ feedId })}>
										<input
											type="hidden"
											name={PIN_FIELD}
											value={feed.pinnedAt === null ? "true" : "false"}
										/>

										<Menu.Item type="submit" mix={[gap(2)]}>
											<PinIcon size={ACTION_ICON_SIZE} />
											{intl.t(feed.pinnedAt === null ? "feeds.pin.submit" : "feeds.pin.remove")}
										</Menu.Item>
									</form>

									{/**
									 * Whether a check that finds posts here is worth interrupting the reader for. It
									 * is a judgement about this publisher, so it is stored on the subscription and
									 * every browser they are reached on shares it; how they are reached is set once,
									 */}
									<form method="post" action={routes.feeds.notify.href({ feedId })}>
										<input
											type="hidden"
											name={NOTIFY_FIELD}
											value={feed.notify ? "false" : "true"}
										/>

										<Menu.Item type="submit" mix={[gap(2)]}>
											{feed.notify ? (
												<BellOffIcon size={ACTION_ICON_SIZE} />
											) : (
												<BellIcon size={ACTION_ICON_SIZE} />
											)}

											{intl.t(feed.notify ? "notifications.feed.off" : "notifications.feed.on")}
										</Menu.Item>
									</form>

									{/**
									 * A post's outbound link is rendered with its campaign metadata and click
									 * identifiers removed, which leaves the reader's arrival unattributed and is what
									 * almost every publisher's server is indifferent to.
									 */}
									<form method="post" action={routes.feeds.linkParameters.href({ feedId })}>
										<input
											type="hidden"
											name={PARAMETERS_FIELD}
											value={feed.keepLinkParameters ? "false" : "true"}
										/>

										<Menu.Item type="submit" mix={[gap(2)]}>
											<LinkIcon size={ACTION_ICON_SIZE} />
											{intl.t(
												feed.keepLinkParameters
													? "feeds.linkParameters.strip"
													: "feeds.linkParameters.keep",
											)}
										</Menu.Item>
									</form>

									<Menu.Separator />

									{/**
									 * How long this feed's posts stay, which is the one control on this page that can
									 * take away a post the reader has not read.
									 */}
									<Menu.Item
										commandfor={velocityMenuId(feedId)}
										command="toggle-popover"
										mix={[justify("between"), gap(4)]}
									>
										<span mix={[flex(), items("center"), gap(2)]}>
											{/** Time running out, which is what every span but one describes. */}
											<HourglassIcon size={ACTION_ICON_SIZE} />
											{intl.t("feeds.velocity.legend")}
										</span>

										<span mix={[text("xs"), fg("neutral.muted"), currentValue()]}>
											{intl.t(`feeds.velocity.name.${feed.velocity}` as const)}
										</span>
									</Menu.Item>

									{/**
									 * Which group this feed reads in, which is a thing done to the feed the way
									 * checking it and setting its span are. The row wears the answer, so the
									 * filing is legible without opening anything.
									 */}
									<Menu.Item
										commandfor={folderMenuId(feedId)}
										command="toggle-popover"
										mix={[justify("between"), gap(4)]}
									>
										<span mix={[flex(), items("center"), gap(2)]}>
											{/** A folder, which is what the feed is being put into. */}
											<FolderIcon size={ACTION_ICON_SIZE} />
											{intl.t("folders.file.legend")}
										</span>

										<span mix={[text("xs"), fg("neutral.muted"), currentValue()]}>
											{feed.folderTitle ?? intl.t("folders.file.none")}
										</span>
									</Menu.Item>
								</>
							)}
							{changes && leavesFeeds && <Menu.Separator />}

							{leavesFeeds && (
								<Menu.Item
									danger
									commandfor={unfollowPromptId(feedId)}
									command="show-modal"
									mix={[gap(2)]}
								>
									{/** The tie between this reader and the feed, drawn as the broken link it becomes. */}
									<UnlinkIcon size={ACTION_ICON_SIZE} />
									{intl.t("feeds.unfollow.submit")}
								</Menu.Item>
							)}
						</Menu>
					</>
				)}

				{changes && (
					<Menu id={velocityMenuId(feedId)} aria-label={intl.t("feeds.velocity.legend")}>
						{/**
						 * One form around every row, so each row is a submit carrying its own value. The
						 * name leads and the span follows it quietly: a reader picking between these is
						 * matching a kind of feed to a length of time, and the two read as one line rather
						 */}
						<form method="post" action={routes.feeds.velocity.href({ feedId })}>
							<Text mix={[block(), p(2), pb(1), text("xs"), fg("neutral.muted")]}>
								{intl.t("feeds.velocity.description")}
							</Text>

							{VELOCITIES.map((velocity) => (
								<Menu.Item
									key={velocity}
									type="submit"
									name={VELOCITY_FIELD}
									value={velocity}
									aria-selected={velocity === feed.velocity ? "true" : undefined}
									mix={[justify("between"), gap(4)]}
								>
									<span>{intl.t(`feeds.velocity.name.${velocity}` as const)}</span>
									<span mix={[text("xs"), fg("neutral.muted"), chosenDetail()]}>
										{intl.t(`feeds.velocity.window.${velocity}` as const)}
									</span>
								</Menu.Item>
							))}
						</form>
					</Menu>
				)}

				{/**
				 * Every folder the reader has is a submit of its own, the one it is in is marked,
				 * and the field at the foot files it under a name they type — which is where most
				 * folders come from.
				 */}
				{changes && (
					<Menu id={folderMenuId(feedId)} aria-label={intl.t("folders.file.legend")}>
						<form method="post" action={routes.folders.file.href({ feedId })}>
							<Text mix={[block(), p(2), pb(1), text("xs"), fg("neutral.muted")]}>
								{intl.t("folders.file.description")}
							</Text>

							{folders.map((folder) => (
								<Menu.Item
									key={folder.id}
									type="submit"
									name={FOLDER_FIELD}
									value={folder.id}
									aria-selected={folder.id === feed.folderId ? "true" : undefined}
									mix={[justify("between"), gap(4)]}
								>
									<span>{folder.title}</span>
								</Menu.Item>
							))}

							{/**
							 * Takes the feed out of the folder it is in, which is the empty value the
							 * filing route reads as no folder at all. It is offered only to a feed
							 * that is in one, since taking an unfiled feed out of nothing does nothing.
							 */}
							{feed.folderId !== null && (
								<Menu.Item type="submit" name={FOLDER_FIELD} value="">
									{intl.t("folders.file.remove")}
								</Menu.Item>
							)}

							<div mix={[flex(), items("center"), gap(2), p(2)]}>
								<label htmlFor={folderFieldId(feedId)} mix={[visuallyHidden()]}>
									{intl.t("folders.name.label")}
								</label>

								<input
									id={folderFieldId(feedId)}
									type="text"
									name={FOLDER_TITLE_FIELD}
									placeholder={intl.t("folders.name.placeholder")}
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

								<Button type="submit" size="sm">
									{intl.t("folders.file.submit")}
								</Button>
							</div>
						</form>
					</Menu>
				)}
			</>
		);
	};
}

/** What the last looks at a feed kept running into, which takes two lines where one is short. */
export function FeedFailure(handle: Handle<{ label: string }>) {
	return () => (
		<Badge color="danger" variant="secondary" mix={raw({ whiteSpace: "normal" })}>
			{handle.props.label}
		</Badge>
	);
}

/** What stands on the page of a feed the reader does not follow. */
export function FeedNotFound(handle: Handle<{ intl: I18n }>) {
	return () => {
		let { intl } = handle.props;

		return (
			/** Level 2, since the layout's own page heading is the document's only `h1`. */
			<HeadingScope level={2}>
				<Empty>
					<Empty.Title>{intl.t("feeds.show.notFound.title")}</Empty.Title>
					<Empty.Description>{intl.t("feeds.show.notFound.description")}</Empty.Description>
					<Empty.Action>
						<LinkButton href={routes.reading.index.href()} size="sm">
							{intl.t("feeds.show.notFound.back")}
						</LinkButton>
					</Empty.Action>
				</Empty>
			</HeadingScope>
		);
	};
}

export namespace FeedPage {
	/** One line of copy the page says an action's outcome in, and the tone it wears. */
	export interface Note {
		message: string;
		color: "success" | "warning" | "neutral";
	}

	export interface Props {
		intl: I18n;
		feed: UserStore.FeedSummary;
		entries: TimelineView.Entry[];
		/** Where this page sits in the feed, and the ways off both ends of it. */
		placement: ListPaging.Placement;
		/** Whether a row carries the mark that keeps a post. */
		saving: boolean;
		/** Whether whoever is here may stop following the feed. */
		leavesFeeds: boolean;
		/** What the last action did, or `null` for an ordinary visit. */
		note: Note | null;
		/**
		 * How many posts a day the feed publishes, once that is enough to suggest keeping them for
		 * less time, or `null` for a feed with nothing to suggest.
		 */
		busyRate: number | null;
		/** Whether the place asked for is gone, so the newest page is shown instead. */
		isStale: boolean;
	}
}

/** Renders one feed under its header: what it is, what there is to report, and its posts. */
export default function FeedPage(handle: Handle<FeedPage.Props>) {
	return () => {
		let { busyRate, entries, feed, intl, isStale, leavesFeeds, note, placement, saving } =
			handle.props;

		return (
			<div mix={[vstack({ gap: 6 })]}>
				{/**
				 * The warning the reader has to read before the feed goes, kept off the page
				 * itself: the prompt is a native `dialog` the trigger opens through Invoker
				 * Commands, so the sentence costs nothing until it is the thing being decided.
				 */}
				{leavesFeeds && (
					<HeadingScope level={2}>
						<Confirm id={unfollowPromptId(feed.id)}>
							<Confirm.Form
								action={routes.feeds.unfollow.href({ feedId: feed.id })}
								/**
								 * Letting go of a feed is left to the browser to navigate, so the list it
								 * answers with arrives as a new document and this prompt goes with the old one.
								 */
								data-rmx-document=""
							>
								<input type="hidden" name="_method" value="DELETE" />
								<Confirm.Header>
									<Confirm.Title>{intl.t("feeds.unfollow.title")}</Confirm.Title>
									<Confirm.Description>
										{intl.t("feeds.unfollow.confirm", { title: feed.title })}
									</Confirm.Description>
								</Confirm.Header>
								<Confirm.Footer>
									<Confirm.Cancel>{intl.t("feeds.unfollow.cancel")}</Confirm.Cancel>
									<Confirm.Action>{intl.t("feeds.unfollow.submit")}</Confirm.Action>
								</Confirm.Footer>
							</Confirm.Form>
						</Confirm>
					</HeadingScope>
				)}

				{/**
				 * Under the name it describes and above the posts it explains: what the feed says it
				 * is, when it was last looked at, and what the last looks recorded. A feed that is
				 * fine says only the first two, so a badge on this line means something is wrong.
				 */}
				{(feed.description || busyRate !== null) && (
					<div mix={[vstack({ gap: 1 }), maxIs(PAGE_COLUMN)]}>
						{feed.description && <Text mix={[fg("neutral")]}>{feed.description}</Text>}

						{/**
						 * The measurement, put to the reader as a question and left there. It reads beside
						 * what the feed is rather than beside the control that answers it, because it is
						 * news about the feed: how much it publishes, and that nothing currently leaves.
						 */}
						{busyRate !== null && (
							<Text mix={[text("xs"), fg("neutral.muted")]}>
								{intl.t("feeds.velocity.suggestion", { count: Math.round(busyRate) })}
							</Text>
						)}
					</div>
				)}

				{note && (
					<Alert color={note.color} mix={pageNote()}>
						<Alert.Description>{note.message}</Alert.Description>
					</Alert>
				)}

				{isStale && <StalePlace intl={intl} href={routes.feed.href({ feed: feed.id })} />}

				{entries.length > 0 ? (
					<Timeline entries={entries} copy={timelineCopy(intl)} saving={saving} {...placement} />
				) : (
					/** Level 2, since the layout's own page heading is the document's only `h1`. */
					<HeadingScope level={2}>
						<Empty>
							<Empty.Title>{intl.t("feeds.show.empty.title")}</Empty.Title>
							<Empty.Description>{intl.t("feeds.show.empty.description")}</Empty.Description>
						</Empty>
					</HeadingScope>
				)}
			</div>
		);
	};
}
