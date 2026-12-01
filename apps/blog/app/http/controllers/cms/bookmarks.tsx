/**
 * CMS controller for bookmarks: the list with its quick add, the create and edit forms, and
 * delete. Saving goes through the bookmark service, which reads the page to fill what the
 * form left empty and answers the existing bookmark when a URL was saved before.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure, succeeded } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { SelectBookmark } from "~/database/schema";

import { getAuthUser } from "~/app/http/middleware/auth";
import { flashToast } from "~/app/http/toast";
import { BookmarkPrefillSchema, BookmarkSchema } from "~/app/http/validators/cms/bookmark";
import { PlacementSchema } from "~/app/http/validators/cms/placement";
import { PlacementViewModel } from "~/app/http/view-models/cms/placement";
import jobs from "~/app/jobs";
import { flagOf, isOpen, statusOf } from "~/app/models/bookmarks";
import { bookmarkAddress, bookmarkLabel, cleanUrl } from "~/app/models/post-values";
import { createBookmark, updateBookmark } from "~/app/services/bookmarks";
import { CMSBookmarksActionView, CMSBookmarksIndexView } from "~/resources/views/cms/bookmarks";
import routes from "~/routes/web";

/** How a bookmark's save date reads in the notice of a repeated save. */
const SAVED_ON = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });

/** The empty form, for a new bookmark and for the 404 of one that disappeared. */
const EMPTY_VALUES: CMSBookmarksActionView.FormValues = { title: "", url: "", description: "" };

/** The edit page of a bookmark, opened with the notice that a save found it already saved. */
function duplicateHref(id: string) {
	return `${routes.cms.bookmarks.edit.href({ id })}?duplicate=1`;
}

/**
 * What the edit page says about the latest read of the page: nothing until it was read, and
 * for a page that moved, the edit page again with the new address filled in.
 */
function checkOf(record: SelectBookmark, id: string): CMSBookmarksActionView.Check | undefined {
	let status = statusOf(record);
	if (status === null || record.checked_at === null) return undefined;

	let moved = status === "moved" && record.final_url !== null;
	return {
		status,
		httpStatus: record.http_status,
		checkedOn: SAVED_ON.format(new Date(record.checked_at)),
		finalUrl: record.final_url,
		open: isOpen(record),
		...(moved && record.final_url
			? {
					useFinalHref: `${routes.cms.bookmarks.edit.href({ id })}?${new URLSearchParams({ url: record.final_url })}`,
				}
			: {}),
	};
}

/**
 * The form page shown in place of an edit whose bookmark no longer exists.
 *
 * @param id The id the request named.
 * @param placement The collections the replacement can be filed in.
 */
function notFoundModel(
	id: string | undefined,
	placement: PlacementViewModel.Form,
): CMSBookmarksActionView.Props {
	return {
		placement,
		title: "Bookmark not found",
		description: `Bookmark ${id ?? ""} was not found.`,
		mode: "new",
		action: routes.cms.bookmarks.index.href(),
		submitLabel: "Create bookmark",
		values: EMPTY_VALUES,
	};
}

/**
 * CMS bookmark CRUD. Missing auth or ids answer with redirects, while an edit or update
 * target that has disappeared answers with a 404 HTML view.
 */
export default createController(routes.cms.bookmarks, {
	/**
	 * Each bookmark action runs its own inline auth check so it can pick the redirect
	 * fallback that fits its flow.
	 */
	middleware: [],

	actions: {
		/**
		 * Renders the bookmarks list, titled by each bookmark's label so one saved without a
		 * title still reads as its address, with the latest read of each page and the open flag
		 * that puts it in the review queue.
		 * @param ctx Controller context that provides DB bindings.
		 * @returns HTML view model for the CMS bookmarks listing page.
		 */
		index: async (ctx) => {
			let [bookmarks, records] = await Promise.all([
				ctx.models.likes.findAll(),
				ctx.models.bookmarks.findAll(),
			]);
			let items = bookmarks.map((bookmark): CMSBookmarksIndexView.Item => {
				let record = records.get(bookmark.id);
				let flag = record && isOpen(record) ? flagOf(record) : null;
				return {
					id: bookmark.id,
					title: bookmarkLabel(bookmark.meta),
					url: bookmark.meta.url,
					href: routes.cms.bookmarks.edit.href({ id: bookmark.id }),
					deleteAction: routes.cms.bookmarks.destroy.href({ id: bookmark.id }),
					savedAt: bookmark.created_at,
					status: record ? statusOf(record) : null,
					httpStatus: record?.http_status ?? null,
					finalUrl: record?.final_url ?? null,
					...(flag ? { flag } : {}),
				};
			});

			return ctx.render(CMSBookmarksIndexView, { items });
		},

		/**
		 * Saves the full form or the quick add's URL alone. A URL already bookmarked lands on
		 * that bookmark's edit page instead of creating a second one. A new bookmark is archived
		 * in the background, and a page that could not be read while saving is read again.
		 * @param ctx Controller context with form data and DB access.
		 * @returns See Other redirect to login, or to the saved or existing bookmark's edit page.
		 */
		create: async (ctx) => {
			let user = getAuthUser();
			if (!user)
				return redirect(routes.auth.login.index.href(), { status: redirect.Status.SeeOther });

			let result = await validate(ctx.get(FormData), BookmarkSchema);
			succeeded(result, "Invalid bookmark form data");
			let placement = await validate(ctx.get(FormData), PlacementSchema);
			succeeded(placement, "Invalid bookmark placement");

			let saved = await createBookmark(ctx.models, user.id, result.data);
			if (isFailure(saved)) {
				ctx.log.warn("bookmark.save_failed", { message: saved.error.message });
				return redirect(routes.cms.bookmarks.index.href(), { status: redirect.Status.SeeOther });
			}

			if (saved.data.outcome === "duplicate") {
				return redirect(duplicateHref(saved.data.id), { status: redirect.Status.SeeOther });
			}

			await ctx.models.likes.update(saved.data.id, {
				meta: PlacementViewModel.input(placement.data),
			});
			await ctx.jobs.enqueue(jobs.bookmarks.archive, { postId: saved.data.id });
			if (!saved.data.read) {
				await ctx.jobs.enqueue(jobs.bookmarks.inspect, { postId: saved.data.id });
			}

			flashToast("Bookmark created");
			return redirect(routes.cms.bookmarks.edit.href({ id: saved.data.id }), {
				status: redirect.Status.SeeOther,
			});
		},

		/**
		 * A missing id resolves to a plain redirect, keeping delete links idempotent.
		 * @param ctx Controller context with route params and DB access.
		 * @returns See Other redirect to the bookmarks index in all cases.
		 */
		destroy: async (ctx) => {
			let id = ctx.params.id;
			if (!id)
				return redirect(routes.cms.bookmarks.index.href(), { status: redirect.Status.SeeOther });

			if (await ctx.models.likes.destroy(id)) flashToast("Bookmark deleted");
			return redirect(routes.cms.bookmarks.index.href(), { status: redirect.Status.SeeOther });
		},

		/**
		 * The 404 branch reuses the action view so CMS users stay in context when a bookmark has
		 * disappeared. `?duplicate=1` explains that a save landed here because the URL was saved
		 * before, and `?url=` prefills a new address, such as where a moved page now lives.
		 * @param ctx Controller context with route params and DB access.
		 * @returns Bookmark edit view, or a 404 form view when the record is missing.
		 */
		edit: async (ctx) => {
			let id = ctx.params.id;
			let bookmark = id ? await ctx.models.likes.find(id) : null;
			let topics = await ctx.models.topics.findAll();
			if (!bookmark) {
				return ctx.render(
					CMSBookmarksActionView,
					notFoundModel(id, PlacementViewModel.form(topics)),
					{ status: 404 },
				);
			}

			let record = await ctx.models.bookmarks.find(bookmark.id);
			let query = await validate(ctx.url.searchParams, BookmarkPrefillSchema);
			let prefill = isFailure(query) ? { url: "", duplicate: "" } : query.data;

			let model = {
				title: bookmarkLabel(bookmark.meta),
				description: `Saved on ${SAVED_ON.format(new Date(bookmark.created_at))}.`,
				mode: "edit",
				action: routes.cms.bookmarks.update.href({ id: bookmark.id }),
				submitLabel: "Save bookmark",
				deleteAction: routes.cms.bookmarks.destroy.href({ id: bookmark.id }),
				values: {
					title: bookmark.meta.title,
					url: prefill.url.trim() || bookmark.meta.url,
					description: bookmark.meta.description,
				},
				...(prefill.duplicate
					? {
							notice: `Already bookmarked on ${SAVED_ON.format(new Date(bookmark.created_at))}.`,
						}
					: {}),
				...(record ? { check: checkOf(record, bookmark.id) } : {}),
				placement: PlacementViewModel.form(topics, PlacementViewModel.values(bookmark.meta)),
			} satisfies CMSBookmarksActionView.Props;

			return ctx.render(CMSBookmarksActionView, model);
		},

		/**
		 * The form for a new bookmark. `?url=` prefills it, which is what a share-sheet shortcut
		 * opens; a URL already bookmarked opens that bookmark instead.
		 * @param ctx Controller context with the query and DB bindings.
		 * @returns New-mode form view, or a redirect to the bookmark already holding the URL.
		 */
		new: async (ctx) => {
			let query = await validate(ctx.url.searchParams, BookmarkPrefillSchema);
			let shared = isFailure(query) ? "" : query.data.url.trim();
			let url = shared === "" ? "" : cleanUrl(shared);

			if (url !== "") {
				let holder = await ctx.models.bookmarks.findByAddress(bookmarkAddress(url));
				if (holder) {
					return redirect(duplicateHref(holder.post_id), { status: redirect.Status.SeeOther });
				}
			}

			let model = {
				title: "New bookmark",
				description: "Paste a URL to keep the page it points to.",
				mode: "new",
				action: routes.cms.bookmarks.index.href(),
				submitLabel: "Create bookmark",
				values: { ...EMPTY_VALUES, url },
				placement: PlacementViewModel.form(await ctx.models.topics.findAll()),
			} satisfies CMSBookmarksActionView.Props;

			return ctx.render(CMSBookmarksActionView, model);
		},

		/**
		 * Saves an edit, which also marks the bookmark reviewed. A URL another bookmark already
		 * holds is refused with the form shown again, linking to that bookmark; a new URL is
		 * read and archived in the background.
		 *
		 * @param ctx Controller context with params, form data, and DB access.
		 * @returns See Other redirect to the edit page, the form again with a 409 on a taken URL, or a 404 form view when the target is missing.
		 */
		update: async (ctx) => {
			let user = getAuthUser();
			let id = ctx.params.id;
			if (!user || !id)
				return redirect(routes.cms.bookmarks.index.href(), { status: redirect.Status.SeeOther });

			let result = await validate(ctx.get(FormData), BookmarkSchema);
			succeeded(result, "Invalid bookmark form data");
			let placement = await validate(ctx.get(FormData), PlacementSchema);
			succeeded(placement, "Invalid bookmark placement");

			let updated = await updateBookmark(ctx.models, id, user.id, result.data);

			if (updated.outcome === "missing") {
				return ctx.render(
					CMSBookmarksActionView,
					notFoundModel(id, PlacementViewModel.form(await ctx.models.topics.findAll())),
					{ status: 404 },
				);
			}

			if (updated.outcome === "duplicate") {
				let holder = await ctx.models.likes.find(updated.id);
				let model = {
					title: result.data.title || result.data.url,
					description: "Another bookmark already holds this URL.",
					mode: "edit",
					action: routes.cms.bookmarks.update.href({ id }),
					submitLabel: "Save bookmark",
					deleteAction: routes.cms.bookmarks.destroy.href({ id }),
					values: result.data,
					conflict: {
						label: holder ? bookmarkLabel(holder.meta) : result.data.url,
						href: routes.cms.bookmarks.edit.href({ id: updated.id }),
					},
					placement: PlacementViewModel.form(
						await ctx.models.topics.findAll(),
						PlacementViewModel.submitted(placement.data),
					),
				} satisfies CMSBookmarksActionView.Props;

				return ctx.render(CMSBookmarksActionView, model, { status: 409 });
			}

			await ctx.models.likes.update(id, { meta: PlacementViewModel.input(placement.data) });
			if (updated.moved) {
				await ctx.jobs.enqueue(jobs.bookmarks.inspect, { postId: id });
				await ctx.jobs.enqueue(jobs.bookmarks.archive, { postId: id });
			}

			flashToast("Bookmark saved");
			return redirect(routes.cms.bookmarks.edit.href({ id }), { status: redirect.Status.SeeOther });
		},
	},
});
