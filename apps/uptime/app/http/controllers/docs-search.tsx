/**
 * `/docs/search?q=` answers a reader's question from every page's body, best answers first,
 * each labelled by kind and linked to the section that matched. With no match, or no
 * question yet, it offers the pages most readers want and a way to reach a person.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import { SEO } from "~/app/initializers/seo";
import { findDoc, listDocs } from "~/app/services/docs";
import { searchDocs } from "~/app/services/docs-search";
import DocsLayout, { buildDocsLabels } from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import { buildMarketingChrome } from "~/resources/layouts/marketing";
import DocsSearchView from "~/resources/views/docs/search";
import routes from "~/routes/web";

/** The pages offered before a question and after one finds nothing, in this order. */
const POPULAR_PATHS = [
	"/docs/quickstart",
	"/docs/guides/add-a-monitor",
	"/docs/guides/choose-who-gets-alerted",
	"/docs/guides/publish-a-status-page",
	"/docs/troubleshooting/not-receiving-alerts",
	"/docs/troubleshooting/alerts-but-site-is-up",
];

/** The longest question searched; anything past it is a paste, not a question. */
const MAX_QUERY_LENGTH = 200;

/** GET /docs/search — the results page, kept out of search engines' indexes. */
export default createAction(routes.docs.search, async (ctx) => {
	let t = ctx.intl.t;
	let query = (ctx.url.searchParams.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH);
	let sections = await listDocs();
	let { results } = await searchDocs(query);
	let popular = POPULAR_PATHS.flatMap((path) => findDoc(sections, path) ?? []);

	ctx.log.set({ docs_search: { query, results: results.length } });

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={`${t("docs.search.title")} | ${t("docs.meta.title")}`}
			locale={ctx.locale}
			seo={{
				canonical: SEO.canonical(ctx.url),
				robots: SEO.robotsTag({ index: false, follow: true }),
			}}
		>
			<DocsLayout
				isSignedIn={getViewer() !== null}
				chrome={buildMarketingChrome(t)}
				sections={sections}
				activePath={routes.docs.search.href()}
				labels={buildDocsLabels(t)}
			>
				<DocsSearchView query={query} results={results} popular={popular} t={t} />
			</DocsLayout>
		</DocumentLayout>,
	);
});
