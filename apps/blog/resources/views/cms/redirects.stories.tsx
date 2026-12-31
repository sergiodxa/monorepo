/**
 * The redirects in the CMS: the list with each status code and long paths, one code's tab with
 * nothing under it, the first run, and the form that creates one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { listUrl, UNBROKEN } from "~/app/test/stories-cms";
import { CMSRedirectsIndexView, CMSRedirectsNewView } from "~/resources/views/cms/redirects";
import routes from "~/routes/web";

const LIST = routes.cms.redirects.index.href();

/** One rule's row. */
function redirect(from: string, to: string, status: number): CMSRedirectsIndexView.Item {
	return { from, to, status, deleteAction: `${LIST}?from=${encodeURIComponent(from)}` };
}

const ITEMS = [
	redirect("/blog", "/", 301),
	redirect("/talks", "https://example.com/talks", 302),
	redirect(`/articles/${UNBROKEN}`, `/articles/streaming/${UNBROKEN}`, 308),
];

export default {
	list: () => renderPage(CMSRedirectsIndexView, { url: listUrl(LIST), items: ITEMS }),
	noneWithThisCode: () =>
		renderPage(CMSRedirectsIndexView, { url: listUrl(LIST, "?status=307"), items: ITEMS }),
	firstRun: () => renderPage(CMSRedirectsIndexView, { url: listUrl(LIST), items: [] }),
	newRedirect: () =>
		renderPage(CMSRedirectsNewView, {
			title: "New redirect",
			description: "Send an old path to a new address. The site has 3 redirects so far.",
			action: LIST,
		}),
} satisfies Stories;
