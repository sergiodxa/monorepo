/**
 * The glossary in the CMS: the list with a long definition, filtered and empty, and the form for a
 * new term and a saved one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { listUrl } from "~/app/test/stories-cms";
import { CMSGlossaryActionView, CMSGlossaryIndexView } from "~/resources/views/cms/glossary";
import routes from "~/routes/web";

const LIST = routes.cms.glossary.index.href();

/** One term's row. */
function term(name: string, slug: string, definition: string): CMSGlossaryIndexView.Item {
	return {
		id: slug,
		term: name,
		slug,
		definition,
		createdAt: "2026-10-01T00:00:00.000Z",
		href: routes.cms.glossary.edit.href({ id: slug }),
		publicHref: `${routes.glossary.href()}#${slug}`,
		deleteAction: routes.cms.glossary.destroy.href({ id: slug }),
	};
}

const ITEMS = [
	term("SSR", "ssr", "Rendering a page's HTML on the server, for every request."),
	term(
		"Cumulative Layout Shift",
		"cumulative-layout-shift",
		"How much the page moves while it loads, summed over every shift the reader did not cause, which a reserved space for each late image or frame keeps close to zero.",
	),
	term("CSP", "csp", ""),
];

export default {
	list: () => renderPage(CMSGlossaryIndexView, { url: listUrl(LIST), items: ITEMS }),
	noMatch: () => renderPage(CMSGlossaryIndexView, { url: listUrl(LIST, "?q=wasm"), items: ITEMS }),
	firstRun: () => renderPage(CMSGlossaryIndexView, { url: listUrl(LIST), items: [] }),
	newTerm: () =>
		renderPage(CMSGlossaryActionView, {
			title: "New term",
			description: "The glossary holds 37 terms.",
			mode: "new",
			action: LIST,
			submitLabel: "Create term",
			values: { term: "", title: "", slug: "", definition: "" },
		}),
	saved: () =>
		renderPage(CMSGlossaryActionView, {
			title: "SSR",
			description: `Listed at ${routes.glossary.href()}#ssr.`,
			mode: "edit",
			action: routes.cms.glossary.update.href({ id: "ssr" }),
			submitLabel: "Save term",
			deleteAction: routes.cms.glossary.destroy.href({ id: "ssr" }),
			publicHref: `${routes.glossary.href()}#ssr`,
			values: {
				term: "SSR",
				title: "Server-Side Rendering",
				slug: "ssr",
				definition: "Rendering a page's HTML on the server, for **every** request.",
			},
		}),
} satisfies Stories;
