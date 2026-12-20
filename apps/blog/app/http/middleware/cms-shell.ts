/**
 * Publishes what the CMS sidebar counts on every CMS page: Webmentions and readers' comments
 * waiting for moderation, flagged bookmarks and story characters awaiting a profile. It
 * runs behind the admin guard, so an anonymous request never pays for the reads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { createContextKey } from "remix/router";

import { currentRequest } from "~/app/http/current-request";

/** The queues the CMS sidebar draws as counts beside their rows. */
export interface CMSShellData {
	pendingWebmentions: number;
	openBookmarkFlags: number;
	/** Characters the story import found whose profile the author has yet to write. */
	charactersToReview: number;
	/** Readers' comments held for review. */
	pendingComments: number;
}

const CMS_SHELL_KEY = createContextKey<CMSShellData>();

/** Reads every queue size before the page renders, in parallel. */
let cmsShell: Middleware = async (ctx, next) => {
	let [pending, open, characters, comments] = await Promise.all([
		ctx.models.webmentions.query().where({ status: "pending" }).count(),
		ctx.models.bookmarks.findOpen(),
		ctx.models.storyCharacters.query().where({ reviewed_at: null }).count(),
		ctx.models.storyComments.query().where({ status: "pending" }).count(),
	]);
	ctx.set(CMS_SHELL_KEY, {
		pendingWebmentions: pending,
		openBookmarkFlags: open.size,
		charactersToReview: characters,
		pendingComments: comments,
	});
	return next();
};

export default cmsShell;

/**
 * The counts this request's CMS page draws, or `null` on a page rendered outside the CMS
 * guards, such as a test rendering one view, which then draws the sidebar without counts.
 */
export function readCMSShell(): CMSShellData | null {
	let ctx = currentRequest();
	return ctx?.has(CMS_SHELL_KEY) ? (ctx.get(CMS_SHELL_KEY) ?? null) : null;
}
