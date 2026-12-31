/**
 * One help page: its header with the plan it needs, the body its module draws, a route
 * to a person, a hand-picked "Up next", and the helpfulness vote. An unknown slug answers
 * 404 with the docs' own not-found page, which suggests where to go instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { searchQueryFromPath } from "@sdxc/ui/docs";
import { createAction } from "remix/router";

import { isAuthenticated } from "~/app/http/middleware/auth";
import { SEO } from "~/app/initializers/seo";
import { getVisitedViewer } from "~/app/services/support/visited-viewer";
import { landingTranslate } from "~/resources/components/marketing/figures";
import { docsFigures } from "~/resources/docs/figures";
import {
	docHref,
	findDocPage,
	loadDocBody,
	pageDescription,
	pageTitle,
} from "~/resources/docs/registry";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import HelpFeedback from "~/resources/views/docs/feedback";
import HelpNotFound from "~/resources/views/docs/not-found";
import HelpPage from "~/resources/views/docs/page";
import routes from "~/routes/web";

/** The query a vote redirects back with, so the page thanks the reader in place of the form. */
export const FEEDBACK_SENT_PARAM = "feedback";

export default createAction(routes.docs.show, async (ctx) => {
	let t = landingTranslate(ctx.intl, ctx.locale);
	let isSignedIn = isAuthenticated();
	let page = findDocPage(ctx.params.slug ?? "");

	if (!page) {
		return ctx.render(
			<DocumentLayout assets={ctx.assets} title={t("docs.notFound.title")} locale={ctx.locale}>
				<DocsLayout t={t} isSignedIn={isSignedIn} activePath={ctx.url.pathname}>
					<HelpNotFound t={t} query={searchQueryFromPath(ctx.url.pathname)} />
				</DocsLayout>
			</DocumentLayout>,
			{ status: 404 },
		);
	}

	let module = await loadDocBody(page.slug, ctx.locale);
	let title = pageTitle(t, page.slug);
	let description = pageDescription(t, page.slug);
	let Body = module.default;
	let path = docHref(page.slug);
	let sent = ctx.url.searchParams.get(FEEDBACK_SENT_PARAM) === "sent";

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={`${title} · ${t("docs.title")}`}
			description={description}
			locale={ctx.locale}
			seo={{
				canonical: SEO.canonical(path),
				og: { type: "article" },
				schema: [
					SEO.schema.webPage({
						name: title,
						description,
						url: path,
						inLanguage: ctx.locale,
					}),
					SEO.schema.breadcrumbs([
						{ name: t("docs.eyebrow"), url: routes.docs.index.href() },
						{ name: title, url: path },
					]),
				],
			}}
		>
			<DocsLayout
				t={t}
				isSignedIn={isSignedIn}
				activePath={path}
				toc={module.TOC}
				footer={getVisitedViewer() === null && <HelpFeedback t={t} path={path} sent={sent} />}
			>
				<HelpPage t={t} intl={ctx.intl} locale={ctx.locale} page={page}>
					<Body t={t} figures={docsFigures(ctx.locale)} locale={ctx.locale} />
				</HelpPage>
			</DocsLayout>
		</DocumentLayout>,
	);
});
