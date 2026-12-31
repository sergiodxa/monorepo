/**
 * `/docs` is the help centre's front door: it opens on a question with a search field,
 * offers the first tasks a new team takes in order, then every section with what it
 * covers and the guides readers open most, so nobody has to read the sidebar to start.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import type { MockupArea } from "~/resources/components/marketing/product-mockups";

import { getViewer } from "~/app/http/middleware/auth";
import { SEO } from "~/app/initializers/seo";
import { findDoc, listDocs } from "~/app/services/docs";
import DocsLayout, { buildDocsLabels } from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import { buildMarketingChrome } from "~/resources/layouts/marketing";
import DocsHubView from "~/resources/views/docs/hub";
import routes from "~/routes/web";

/** The first tasks a new team takes, in the order they take them. */
const START_PATHS = [
	"/docs/quickstart",
	"/docs/guides/add-a-monitor",
	"/docs/guides/choose-who-gets-alerted",
	"/docs/guides/publish-a-status-page",
	"/docs/team/invites",
];

/** The guides readers open most, each with the screen it walks through. */
const POPULAR: ReadonlyArray<{ path: string; area: MockupArea }> = [
	{ path: "/docs/guides/monitor-a-cron-job", area: "cron" },
	{ path: "/docs/guides/check-a-sign-in-flow", area: "flow" },
	{ path: "/docs/guides/schedule-maintenance", area: "maintenance" },
];

/** GET /docs — the documentation hub. */
export default createAction(routes.docs.index, async (ctx) => {
	let t = ctx.intl.t;
	let sections = await listDocs();
	let start = START_PATHS.flatMap((path) => findDoc(sections, path) ?? []);
	let popular = POPULAR.flatMap(({ path, area }) => {
		let doc = findDoc(sections, path);
		return doc ? [{ doc, area }] : [];
	});

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={t("docs.meta.title")}
			locale={ctx.locale}
			seo={{
				description: t("docs.meta.description"),
				canonical: SEO.canonical(ctx.url),
				schema: SEO.schema.webPage({
					name: t("docs.hub.title"),
					description: t("docs.meta.description"),
					url: ctx.url.href,
					inLanguage: ctx.locale,
				}),
			}}
		>
			<DocsLayout
				isSignedIn={getViewer() !== null}
				chrome={buildMarketingChrome(t)}
				sections={sections}
				activePath={routes.docs.index.href()}
				labels={buildDocsLabels(t)}
			>
				<DocsHubView sections={sections} start={start} popular={popular} t={t} />
			</DocsLayout>
		</DocumentLayout>,
	);
});
