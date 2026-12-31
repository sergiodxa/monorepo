/**
 * Label controller for `GET /tags/:tag`: the posts a reader kept under one label, newest
 * first, as one list. It is the saved list narrowed to one reason for keeping.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";

import { redirect } from "@sdxc/http/response";
import { parsePageParams } from "@sdxc/pagination";
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { RefusalReason } from "~/app/policies/access";
import type { TagPage as TagPageView } from "~/resources/views/reading/tag";

import { chrome } from "~/app/http/controllers/chrome";
import { placePage } from "~/app/http/controllers/list-paging";
import { TAG_PARAM } from "~/app/http/controllers/tags/create";
import {
	keepingLinkParameters,
	taggingCopy,
	timelineCopy,
	timelineEntries,
} from "~/app/http/controllers/timeline-entries";
import { isFrameRequest } from "~/app/http/frames";
import { getViewer } from "~/app/http/middleware/auth";
import requireUser from "~/app/http/middleware/require-user";
import { features } from "~/app/initializers/flags";
import { userStore } from "~/app/models/user-store";
import { offers } from "~/app/services/support/visited-viewer";
import AppLayout from "~/resources/layouts/app";
import StalePlace from "~/resources/views/reading/stale-place";
import TagPage, { TagActions, TagNotFound } from "~/resources/views/reading/tag";
import Timeline from "~/resources/views/timeline";
import routes from "~/routes/web";

/** How many posts one page of the list holds, which is the number every other list shows. */
const PAGE_SIZE = 25;

/** The path this route matches, which carries the label being read. */
const Params = s.object({ tag: s.string() });

/** What an action has to report, before the request's translator has put it in words. */
interface Note {
	/** The sentence in the reader's language, from the request's translator. */
	text: (t: Translate) => string;
	color: TagPageView.Note["color"];
}

/**
 * The copy and tone for the outcome a label action redirects back with, or `null` when this
 * is an ordinary visit.
 *
 * @param outcome - The redirect's `tag` parameter, as it arrived.
 */
function tagNote(outcome: string | null): Note | null {
	if (outcome === "created") return { text: (t) => t("tags.created"), color: "success" };
	if (outcome === "renamed") return { text: (t) => t("tags.renamed"), color: "success" };
	if (outcome === "duplicate") return { text: (t) => t("tags.duplicate"), color: "warning" };
	if (outcome === "tag-exists") return { text: (t) => t("tags.duplicate"), color: "warning" };
	if (outcome === "tag-name-invalid") return { text: (t) => t("tags.invalid"), color: "warning" };
	if (outcome === "tag-limit") return { text: (t) => t("tags.full"), color: "warning" };
	if (outcome === "not-entitled") return { text: (t) => t("tags.notEntitled"), color: "warning" };
	if (outcome === "switched-off") return { text: (t) => t("tags.switchedOff"), color: "warning" };
	return null;
}

/**
 * The URL of one page of the list, which is what the timeline's older and newer links
 * carry: the cursor alone would resolve against whatever page the browser is on.
 *
 * @param tagId - The label being paged through.
 * @param cursor - The boundary the store minted, or `null` for the newest page.
 * @param extra - Parameters this page's address has to carry beyond the cursor.
 */
function tagUrl(tagId: string, cursor: string | null, extra: Record<string, string> = {}): string {
	let params = new URLSearchParams();
	if (cursor !== null) params.set("cursor", cursor);
	for (let [name, value] of Object.entries(extra)) params.set(name, value);

	let base = routes.tag.href({ tag: tagId });
	let query = params.toString();
	return query.length === 0 ? base : `${base}?${query}`;
}

/**
 * Where a reader who may not label lands: the posts they kept, carrying the upgrade note
 * when their plan is what refused.
 *
 * @param reason - The code the reader's object refused labelling with.
 */
function savedRefusal(reason: RefusalReason): string {
	if (reason !== "not-entitled") return routes.saved.href();

	let query = new URLSearchParams({ [TAG_PARAM]: reason });
	return `${routes.saved.href()}?${query}`;
}

/** The `id` the page's own list of label names is offered under. */
function optionsId(tagId: string): string {
	return `tag-names-${tagId}`;
}

/** GET /tags/:tag — the kept posts under one label, and the ways to act on the label. */
export default createAction(routes.tag, {
	middleware: [requireUser],
	async handler(ctx) {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let { tag: tagId } = s.parse(Params, ctx.params);
		let store = userStore(viewer.id);

		/**
		 * This list is the whole of what labels are for, so a reader who may not label is sent
		 * to the posts they kept: with the note a refused label action shows when their plan
		 * lacks labels, and plainly when labels are turned off for everybody.
		 */
		let labelling = await store.labelling();
		if (!labelling.ok) {
			return redirect(savedRefusal(labelling.reason), { status: redirect.Status.SeeOther });
		}

		let tag = await store.getTag(tagId);

		if (!tag) {
			return ctx.render(
				<AppLayout
					assets={ctx.assets}
					documentTitle={ctx.intl.t("tags.notFound.title")}
					heading={ctx.intl.t("tags.notFound.title")}
					locale={ctx.locale}
					{...await chrome(ctx)}
				>
					<TagNotFound intl={ctx.intl} />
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

		let page = await store.taggedQueue(tagId, { cursor, limit: PAGE_SIZE });

		/**
		 * A cursor the store no longer decodes leaves the reader holding a place that is gone,
		 * so the newest page is shown with a note saying where they landed.
		 */
		let isStaleCursor = !page.ok;
		if (!page.ok) page = await store.taggedQueue(tagId, { cursor: null, limit: PAGE_SIZE });
		if (!page.ok) throw new Error("The first page of a timeline decodes without a cursor");

		/** The list gathers every feed, so a row names the one its post came from. */
		let entries = timelineEntries(
			ctx,
			page.items,
			new Map(page.feeds.map((feed) => [feed.id, feed.title])),
			true,
			keepingLinkParameters(page.feeds),
		);

		let place = placePage({
			address: (at, extra) => tagUrl(tagId, at, extra),
			params: ctx.url.searchParams,
			cursor,
			isStaleCursor,
			rows: entries.length,
			pageSize: PAGE_SIZE,
			cursors: page.cursors,
		});

		let [paging, saving] = await Promise.all([
			ctx.flags.get(features.infinitePagination),
			ctx.flags.get(features.savedPosts),
		]);

		let placement = paging ? place : { ...place, continueSrc: null, resumeSrc: null };

		/** Every label the reader has, which the field on each row offers by name. */
		let tagging = {
			copy: taggingCopy(ctx.intl),
			options: (await store.listTags()).map((held) => held.name),
			optionsId: optionsId(tagId),
		};

		/**
		 * A frame asked for the piece continuing a list already on screen, so it is answered
		 * with that piece alone: the rows, numbered on from the page they continue.
		 */
		if (isFrameRequest(ctx.request)) {
			return ctx.render(
				isStaleCursor ? (
					<StalePlace intl={ctx.intl} href={routes.tag.href({ tag: tagId })} />
				) : (
					<Timeline
						entries={entries}
						copy={timelineCopy(ctx.intl)}
						saving={saving}
						tagging={tagging}
						{...placement}
					/>
				),
			);
		}

		let note = tagNote(ctx.url.searchParams.get(TAG_PARAM));

		let changes = offers("posts:write");

		/** Asked only for whoever may delete the label, since the prompt before it is what says it. */
		let count = changes ? await store.countTagged(tagId) : 0;

		return ctx.render(
			<AppLayout
				assets={ctx.assets}
				documentTitle={tag.name}
				heading={tag.name}
				/** On the label's own line, so acting on it costs a click rather than a scroll. */
				actions={changes && <TagActions intl={ctx.intl} tag={tag} />}
				locale={ctx.locale}
				{...await chrome(ctx)}
			>
				<TagPage
					intl={ctx.intl}
					tag={tag}
					count={count}
					entries={entries}
					placement={placement}
					saving={saving}
					tagging={tagging}
					changes={changes}
					note={note && { message: note.text(ctx.intl.t), color: note.color }}
					isStale={isStaleCursor}
				/>
			</AppLayout>,
		);
	},
});
