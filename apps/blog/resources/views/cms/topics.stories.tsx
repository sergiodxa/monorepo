/**
 * The topics in the CMS: the list of the kinds' and the author's, first run, and the form for a new
 * topic, the author's, a kind's fixed one and a refused save.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { listUrl } from "~/app/test/stories-cms";
import { CMSTopicFormView, CMSTopicsIndexView } from "~/resources/views/cms/topics";
import routes from "~/routes/web";

const LIST = routes.cms.topics.index.href();

/** One topic's row. */
function topic(title: string, slug: string, query: string, builtIn = false) {
	return {
		id: slug,
		title,
		path: `/${slug}`,
		query,
		builtIn,
		createdAt: "2026-10-01T00:00:00.000Z",
		href: routes.cms.topics.edit.href({ id: slug }),
		deleteAction: routes.cms.topics.destroy.href({ id: slug }),
	} satisfies CMSTopicsIndexView.Item;
}

const ITEMS = [
	topic("Articles", "articles", "kind:article", true),
	topic("Tutorials", "tutorials", "kind:tutorial", true),
	topic(
		"Remix on Cloudflare Workers, from the first deploy to production",
		"remix-on-cloudflare-workers",
		"tag:remix tag:cloudflare -kind:bookmark -tag:react-router order:desc",
	),
];

/** The form of a topic the author saved. */
const SAVED: CMSTopicFormView.Props = {
	title: "Edit Remix",
	action: routes.cms.topics.update.href({ id: "remix" }),
	mode: "edit",
	builtIn: false,
	path: "/remix",
	deleteAction: routes.cms.topics.destroy.href({ id: "remix" }),
	values: {
		title: "Remix",
		slug: "remix",
		query: "tag:remix -kind:bookmark",
		description: "Everything about **Remix**, newest first.",
	},
	error: null,
};

export default {
	list: () => renderPage(CMSTopicsIndexView, { url: listUrl(LIST), items: ITEMS }),
	noMatch: () => renderPage(CMSTopicsIndexView, { url: listUrl(LIST, "?q=elm"), items: ITEMS }),
	firstRun: () => renderPage(CMSTopicsIndexView, { url: listUrl(LIST), items: [] }),
	newTopic: () =>
		renderPage(CMSTopicFormView, {
			title: "New topic",
			action: routes.cms.topics.create.href(),
			mode: "new",
			builtIn: false,
			values: { title: "", slug: "", query: "", description: "" },
			error: null,
		}),
	saved: () => renderPage(CMSTopicFormView, SAVED),
	builtIn: () =>
		renderPage(CMSTopicFormView, {
			title: "Edit Articles",
			action: routes.cms.topics.update.href({ id: "articles" }),
			mode: "edit",
			builtIn: true,
			path: "/articles",
			values: {
				title: "Articles",
				slug: "articles",
				query: "kind:article",
				description: "Long-form posts.",
			},
			error: null,
		}),
	refused: () =>
		renderPage(CMSTopicFormView, { ...SAVED, error: "Another topic already uses this slug." }),
} satisfies Stories;
