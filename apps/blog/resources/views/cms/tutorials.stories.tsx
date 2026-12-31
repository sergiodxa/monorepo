/**
 * The tutorials in the CMS: the list with tags, filtered and empty, and the editor for a new
 * tutorial, a saved one and a refused save.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { TutorialViewModel } from "~/app/http/view-models/cms/tutorials";
import { renderPage } from "~/app/test/stories";
import { listUrl, LONG_TITLE, POST_BODY, SCHEDULED_AT } from "~/app/test/stories-cms";
import { CMSTutorialsActionView, CMSTutorialsIndexView } from "~/resources/views/cms/tutorials";
import routes from "~/routes/web";

const LIST = routes.cms.tutorials.index.href();

const ITEMS = TutorialViewModel.index({
	items: [
		{
			id: "drafts",
			title: "Save Drafts in the Browser",
			slug: "save-drafts-in-the-browser",
			preview: true,
			publishedAt: SCHEDULED_AT,
			tags: ["remix@3.0.0", "forms"],
		},
		{
			id: "frames",
			title: "Load a Slow Section in a Frame",
			slug: "load-a-slow-section-in-a-frame",
			preview: false,
			publishedAt: "2026-10-20T00:00:00.000Z",
			tags: ["remix@3.0.0", "cloudflare", "performance", "streaming", "accessibility"],
		},
		{
			id: "long",
			title: LONG_TITLE,
			slug: "everything-i-learned",
			preview: false,
			publishedAt: "2026-09-02T00:00:00.000Z",
			tags: [],
		},
	],
});

export default {
	list: () => renderPage(CMSTutorialsIndexView, { url: listUrl(LIST), items: ITEMS }),
	noMatch: () =>
		renderPage(CMSTutorialsIndexView, { url: listUrl(LIST, "?q=angular"), items: ITEMS }),
	firstRun: () => renderPage(CMSTutorialsIndexView, { url: listUrl(LIST), items: [] }),
	newTutorial: () => renderPage(CMSTutorialsActionView, TutorialViewModel.new({})),
	saved: () =>
		renderPage(
			CMSTutorialsActionView,
			TutorialViewModel.edit({
				tutorial: {
					id: "frames",
					title: "Load a Slow Section in a Frame",
					slug: "load-a-slow-section-in-a-frame",
					excerpt: "Paint the page first, then the part that waits.",
					teaser: "One slow query should not hold the whole page.",
					tags: ["remix@3.0.0", "cloudflare"],
					content: POST_BODY,
					published_at: "2026-10-20T00:00:00.000Z",
				},
			}),
		),
	teaserTooLong: () =>
		renderPage(
			CMSTutorialsActionView,
			TutorialViewModel.rejected({
				data: {
					title: "Load a Slow Section in a Frame",
					excerpt: "Paint the page first.",
					teaser: "One slow query should not hold the whole page. ".repeat(6).trim(),
					tags: "remix@3.0.0",
					content: POST_BODY,
				},
				teaserError: "The teaser is 58 characters too long to share on X",
			}),
		),
} satisfies Stories;
