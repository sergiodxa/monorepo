/**
 * The notes and TILs in the CMS: each kind's list and editor, and content too long for X.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { ShortPostViewModel } from "~/app/http/view-models/cms/short-posts";
import { renderPage } from "~/app/test/stories";
import { listUrl, SCHEDULED_AT } from "~/app/test/stories-cms";
import { CMSShortPostsActionView, CMSShortPostsIndexView } from "~/resources/views/cms/short-posts";
import routes from "~/routes/web";

const NOTES = routes.cms.notes.index.href();
const TILS = routes.cms.tils.index.href();

/** A note with a link, which counts 23 characters on X. */
const NOTE: ShortPostViewModel.Source = {
	id: "note-1",
	slug: "20261112153000",
	content:
		"Reading about [streaming HTML](https://example.com/streaming) again. The best part is still how little code it takes.",
	published_at: "2026-11-12T15:30:00.000Z",
};

const TIL: ShortPostViewModel.Source = {
	id: "til-1",
	slug: "details-name-makes-an-accordion",
	title: "Details elements that share a name close each other",
	content:
		"Give several `<details>` the same `name` and opening one closes the rest, no script needed.",
	tags: ["html", "accessibility"],
	published_at: "2026-11-20T00:00:00.000Z",
};

const NOTE_ITEMS = ShortPostViewModel.index("note", [
	{ id: "note-2", slug: "20990105", content: "Happy new year!", published_at: SCHEDULED_AT },
	NOTE,
	{ id: "note-3", slug: "20261001", content: "Shipped.", published_at: "2026-10-01T10:00:00.000Z" },
]);

const TIL_ITEMS = ShortPostViewModel.index("til", [
	TIL,
	{
		id: "til-2",
		slug: "field-sizing",
		title:
			"A textarea can grow with field-sizing, and the minimum height still wins over the content",
		content: "`field-sizing: content` does it.",
		tags: [],
		published_at: "2026-10-03T00:00:00.000Z",
	},
]);

/** Content past what X takes beside a permalink. */
const TOO_LONG = "Give several details elements the same name and opening one closes the rest. "
	.repeat(4)
	.trim();

export default {
	notes: () =>
		renderPage(CMSShortPostsIndexView, { url: listUrl(NOTES), kind: "note", items: NOTE_ITEMS }),
	noNotes: () =>
		renderPage(CMSShortPostsIndexView, { url: listUrl(NOTES), kind: "note", items: [] }),
	tils: () =>
		renderPage(CMSShortPostsIndexView, { url: listUrl(TILS), kind: "til", items: TIL_ITEMS }),
	noTilMatch: () =>
		renderPage(CMSShortPostsIndexView, {
			url: listUrl(TILS, "?q=svelte"),
			kind: "til",
			items: TIL_ITEMS,
		}),
	newNote: () => renderPage(CMSShortPostsActionView, ShortPostViewModel.new("note")),
	savedNote: () => renderPage(CMSShortPostsActionView, ShortPostViewModel.edit("note", NOTE)),
	newTil: () => renderPage(CMSShortPostsActionView, ShortPostViewModel.new("til")),
	savedTil: () => renderPage(CMSShortPostsActionView, ShortPostViewModel.edit("til", TIL)),
	tilTooLong: () =>
		renderPage(
			CMSShortPostsActionView,
			ShortPostViewModel.rejected("til", {
				id: TIL.id,
				slug: TIL.slug,
				data: { title: TIL.title, tags: "html", content: TOO_LONG },
				contentError: "The content is 55 characters too long to share on X",
			}),
		),
} satisfies Stories;
