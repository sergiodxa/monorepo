/**
 * Folder controller for `GET /reading/folders/:folder`: every post of every feed a reader
 * filed under one name, newest first, as one stream.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";

import { parsePageParams } from "@sdxc/pagination";
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { FolderPage as FolderPageView } from "~/resources/views/reading/folder";

import { chrome } from "~/app/http/controllers/chrome";
import { FOLDER_PARAM } from "~/app/http/controllers/folders/create";
import { placePage } from "~/app/http/controllers/list-paging";
import { timelineCopy, timelineEntries } from "~/app/http/controllers/timeline-entries";
import { isFrameRequest } from "~/app/http/frames";
import { getViewer } from "~/app/http/middleware/auth";
import requireUser from "~/app/http/middleware/require-user";
import { features } from "~/app/initializers/flags";
import { userStore } from "~/app/models/user-store";
import { offers } from "~/app/services/support/visited-viewer";
import AppLayout from "~/resources/layouts/app";
import FolderPage, { FolderActions, FolderNotFound } from "~/resources/views/reading/folder";
import StalePlace from "~/resources/views/reading/stale-place";
import Timeline from "~/resources/views/timeline";
import routes from "~/routes/web";

/**
 * How many posts one page of a folder holds, which is the number every other list here
 * shows: they are the same rows, and a page is sized to arrive under a reader scrolling
 * rather than to be complete.
 */
const PAGE_SIZE = 25;

/** The path this route matches, which carries the folder being read. */
const Params = s.object({ folder: s.string() });

/** What an action has to report, before the request's translator has put it in words. */
interface Note {
	/** The sentence in the reader's language, from the request's translator. */
	text: (t: Translate) => string;
	color: FolderPageView.Note["color"];
}

/**
 * The copy and tone for the outcome a folder action redirects back with, or `null` when
 * this is an ordinary visit. `missing` needs no entry: a folder the reader does not have
 * renders the not-found page above, which never reaches this.
 *
 * @param outcome - The redirect's `folder` parameter, as it arrived.
 */
function folderNote(outcome: string | null): Note | null {
	if (outcome === "created") return { text: (t) => t("folders.created"), color: "success" };
	if (outcome === "renamed") return { text: (t) => t("folders.renamed"), color: "success" };
	if (outcome === "duplicate") return { text: (t) => t("folders.duplicate"), color: "warning" };
	if (outcome === "invalid") return { text: (t) => t("folders.invalid"), color: "warning" };
	return null;
}

/**
 * The URL of one page of a folder, which is what the timeline's older and newer links
 * carry: the cursor alone would resolve against whatever page the browser is on.
 *
 * @param folderId - The folder being paged through.
 * @param cursor - The boundary the store minted, or `null` for the newest page.
 * @param extra - Parameters this page's address has to carry beyond the cursor.
 */
function folderUrl(
	folderId: string,
	cursor: string | null,
	extra: Record<string, string> = {},
): string {
	let params = new URLSearchParams();
	if (cursor !== null) params.set("cursor", cursor);
	for (let [name, value] of Object.entries(extra)) params.set(name, value);

	let base = routes.folder.href({ folder: folderId });
	let query = params.toString();
	return query.length === 0 ? base : `${base}?${query}`;
}

/** GET /reading/folders/:folder — one folder's posts, and the ways to act on the folder. */
export default createAction(routes.folder, {
	middleware: [requireUser],
	async handler(ctx) {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let { folder: folderId } = s.parse(Params, ctx.params);
		let store = userStore(viewer.id);

		let folder = await store.getFolder(folderId);

		if (!folder) {
			return ctx.render(
				<AppLayout
					assets={ctx.assets}
					documentTitle={ctx.intl.t("folders.notFound.title")}
					heading={ctx.intl.t("folders.notFound.title")}
					locale={ctx.locale}
					{...await chrome(ctx)}
				>
					<FolderNotFound intl={ctx.intl} />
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

		let page = await store.folderTimeline(folderId, { cursor, limit: PAGE_SIZE });

		/**
		 * A cursor the store no longer decodes leaves the reader holding a place that is gone,
		 * so the newest page is shown with a note saying where they landed.
		 */
		let isStaleCursor = !page.ok;
		if (!page.ok) page = await store.folderTimeline(folderId, { cursor: null, limit: PAGE_SIZE });
		if (!page.ok) throw new Error("The first page of a timeline decodes without a cursor");

		/** A folder gathers several publishers, so each row names the one its post came from. */
		let entries = timelineEntries(
			ctx,
			page.items,
			new Map(page.feeds.map((feed) => [feed.id, feed.title])),
		);

		let place = placePage({
			address: (at, extra) => folderUrl(folderId, at, extra),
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

		/**
		 * A frame asked for the piece continuing a list already on screen, so it is answered
		 * with that piece alone: the rows, numbered on from the page they continue. The
		 * chrome and everything said about the folder are already in the document.
		 */
		if (isFrameRequest(ctx.request)) {
			return ctx.render(
				isStaleCursor ? (
					<StalePlace intl={ctx.intl} href={routes.folder.href({ folder: folderId })} />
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

		let note = folderNote(ctx.url.searchParams.get(FOLDER_PARAM));

		let changes = offers("feeds:write");

		return ctx.render(
			<AppLayout
				assets={ctx.assets}
				documentTitle={folder.title}
				heading={folder.title}
				/** On the folder's own line, so acting on the group costs a click rather than a scroll. */
				actions={changes && <FolderActions intl={ctx.intl} folder={folder} />}
				locale={ctx.locale}
				{...await chrome(ctx)}
			>
				<FolderPage
					intl={ctx.intl}
					folder={folder}
					entries={entries}
					placement={placement}
					saving={saving}
					changes={changes}
					note={note && { message: note.text(ctx.intl.t), color: note.color }}
					isStale={isStaleCursor}
				/>
			</AppLayout>,
		);
	},
});
