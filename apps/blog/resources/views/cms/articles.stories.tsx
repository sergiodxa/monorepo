/**
 * The articles in the CMS: the list full, filtered, empty and with a long title, and the editor
 * for a new article, a saved one, a scheduled one and a refused save.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { ArticleViewModel } from "~/app/http/view-models/cms/articles";
import { renderPage } from "~/app/test/stories";
import {
	listUrl,
	LONG_TITLE,
	POST_BODY,
	SCHEDULED_AT,
	SCHEDULED_DAY,
} from "~/app/test/stories-cms";
import { CMSArticlesActionView, CMSArticlesIndexView } from "~/resources/views/cms/articles";
import routes from "~/routes/web";

const LIST = routes.cms.articles.index.href();

/** A published article with every field filled. */
const ARTICLE: ArticleViewModel.SourceEditItem = {
	id: "streaming",
	title: "Streaming HTML from a Worker",
	slug: "streaming-html-from-a-worker",
	locale: "en",
	excerpt: "Send the shell first and let the slow part follow.",
	teaser: "Your page can paint before your data is ready.",
	canonical_url: "https://example.com/streaming",
	content: POST_BODY,
	published_at: "2026-11-12T00:00:00.000Z",
};

const ITEMS = ArticleViewModel.index({
	items: [
		{
			id: "next",
			title: "What Ships Next Year",
			slug: "what-ships-next-year",
			preview: true,
			publishedAt: SCHEDULED_AT,
		},
		{
			id: "streaming",
			title: "Streaming HTML from a Worker",
			slug: "streaming-html-from-a-worker",
			preview: false,
			publishedAt: "2026-11-12T00:00:00.000Z",
		},
		{
			id: "long",
			title: LONG_TITLE,
			slug: "everything-i-learned-about-streaming-html-from-a-worker-while-keeping-islands",
			preview: false,
			publishedAt: "2026-10-02T00:00:00.000Z",
		},
		{ id: "undated", title: "Hello", slug: "hello", preview: false, publishedAt: null },
	],
});

/** Enough articles to fill three pages. */
const MANY = ArticleViewModel.index({
	items: Array.from({ length: 120 }, (_, index) => ({
		id: `article-${index}`,
		title: `Article number ${120 - index}`,
		slug: `article-number-${120 - index}`,
		preview: false,
		publishedAt: new Date(Date.UTC(2026, 9, 1) - index * 86_400_000).toISOString(),
	})),
});

export default {
	list: () => renderPage(CMSArticlesIndexView, { url: listUrl(LIST), items: ITEMS }),
	scheduledTab: () =>
		renderPage(CMSArticlesIndexView, { url: listUrl(LIST, "?status=scheduled"), items: ITEMS }),
	secondPage: () =>
		renderPage(CMSArticlesIndexView, { url: listUrl(LIST, "?page=3"), items: MANY }),
	noMatch: () =>
		renderPage(CMSArticlesIndexView, { url: listUrl(LIST, "?q=kubernetes"), items: ITEMS }),
	firstRun: () => renderPage(CMSArticlesIndexView, { url: listUrl(LIST), items: [] }),
	newArticle: () => renderPage(CMSArticlesActionView, ArticleViewModel.new({})),
	saved: () => renderPage(CMSArticlesActionView, ArticleViewModel.edit({ article: ARTICLE })),
	scheduled: () =>
		renderPage(
			CMSArticlesActionView,
			ArticleViewModel.edit({
				article: { ...ARTICLE, title: LONG_TITLE, teaser: "", published_at: SCHEDULED_AT },
			}),
		),
	teaserTooLong: () =>
		renderPage(
			CMSArticlesActionView,
			ArticleViewModel.rejected({
				id: "streaming",
				data: {
					title: "Streaming HTML from a Worker",
					slug: "streaming-html-from-a-worker",
					locale: "en",
					teaser: "Your page can paint before your data is ready. ".repeat(6).trim(),
					content: POST_BODY,
					published_at: SCHEDULED_DAY,
				},
				teaserError: "The teaser is 62 characters too long to share on X",
			}),
		),
	markdownItCannotParse: () =>
		renderPage(
			CMSArticlesActionView,
			ArticleViewModel.edit({
				article: { ...ARTICLE, content: "A tag left open stops the parser.\n\n{% callout\n" },
			}),
		),
} satisfies Stories;
