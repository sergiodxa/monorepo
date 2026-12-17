/**
 * One help page: its header with the plan it needs, the body its module draws, a route
 * to a person, a hand-picked "Up next", and the helpfulness vote. An unknown slug answers
 * 404 with the docs' own not-found page, which suggests where to go instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";
import { mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { m } from "@sdxc/u/size";
import { text, textDecoration } from "@sdxc/u/typography";
import { Callout } from "@sdxc/ui";
import {
	DocsFeedback,
	DocsNotFound,
	DocsPageHeader,
	NextSteps,
	PlanNotice,
	searchQueryFromPath,
} from "@sdxc/ui/docs";
import { createAction } from "remix/router";

import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";
import type { DocPage, DocSlug } from "~/resources/docs/registry";

import { SUPPORT_FROM_PARAM } from "~/app/http/controllers/support";
import { isAuthenticated } from "~/app/http/middleware/auth";
import { SEO } from "~/app/initializers/seo";
import { getVisitedViewer } from "~/app/services/support/visited-viewer";
import { PUBLISHER } from "~/config/site";
import { landingTranslate } from "~/resources/components/marketing/figures";
import { docsFigures } from "~/resources/docs/figures";
import {
	docHref,
	findDocPage,
	loadDocBody,
	pageDescription,
	pageLink,
	pageTitle,
	sectionTitle,
} from "~/resources/docs/registry";
import DocsLayout, { docsProse } from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

/** The query a vote redirects back with, so the page thanks the reader in place of the form. */
export const FEEDBACK_SENT_PARAM = "feedback";

/** The pages a 404 offers, which are the ones people arrive at docs looking for. */
const NOT_FOUND_SLUGS: DocSlug[] = ["getting-started", "import-opml", "plans", "feed-not-updating"];

export default createAction(routes.docs.show, async (ctx) => {
	let t = landingTranslate(ctx.intl, ctx.locale);
	let isSignedIn = isAuthenticated();
	let page = findDocPage(ctx.params.slug ?? "");

	if (!page) {
		let links = NOT_FOUND_SLUGS.map((slug) => pageLink(t, slug));
		let query = searchQueryFromPath(ctx.url.pathname);

		return ctx.render(
			<DocumentLayout assets={ctx.assets} title={t("docs.notFound.title")} locale={ctx.locale}>
				<DocsLayout t={t} isSignedIn={isSignedIn} activePath={ctx.url.pathname}>
					<DocsNotFound>
						<DocsNotFound.Header>
							<DocsNotFound.Eyebrow>{t("docs.notFound.eyebrow")}</DocsNotFound.Eyebrow>
							<DocsNotFound.Title>{t("docs.notFound.title")}</DocsNotFound.Title>
							<DocsNotFound.Body>{t("docs.notFound.body")}</DocsNotFound.Body>
							<DocsNotFound.Path>{query}</DocsNotFound.Path>
						</DocsNotFound.Header>
						<DocsNotFound.Links>
							<DocsNotFound.LinksTitle>{t("docs.notFound.links")}</DocsNotFound.LinksTitle>
							<DocsNotFound.List>
								{links.map((link) => (
									<DocsNotFound.Link key={link.href} href={link.href}>
										<DocsNotFound.LinkTitle>{link.title}</DocsNotFound.LinkTitle>
										<DocsNotFound.LinkDescription>{link.description}</DocsNotFound.LinkDescription>
									</DocsNotFound.Link>
								))}
							</DocsNotFound.List>
						</DocsNotFound.Links>
					</DocsNotFound>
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
				footer={
					getVisitedViewer() === null && (
						<DocsFeedback id="docs-feedback" state={sent ? "sent" : "idle"}>
							<DocsFeedback.Thanks>{t("docs.feedback.thanks")}</DocsFeedback.Thanks>
							<DocsFeedback.Form
								action={routes.docs.feedback.href()}
								page={path}
								resetScroll="manual"
							>
								<DocsFeedback.Vote>
									<DocsFeedback.Question>{t("docs.feedback.question")}</DocsFeedback.Question>
									<DocsFeedback.Choices>
										<DocsFeedback.Choice value="yes">{t("docs.feedback.yes")}</DocsFeedback.Choice>
										<DocsFeedback.Choice value="no">{t("docs.feedback.no")}</DocsFeedback.Choice>
									</DocsFeedback.Choices>
								</DocsFeedback.Vote>
								<DocsFeedback.Note>
									<DocsFeedback.NoteField>{t("docs.feedback.note")}</DocsFeedback.NoteField>
									<DocsFeedback.Send>{t("docs.feedback.send")}</DocsFeedback.Send>
								</DocsFeedback.Note>
							</DocsFeedback.Form>
						</DocsFeedback>
					)
				}
			>
				<article mix={[mf("h-entry"), docsProse()]} lang={ctx.locale}>
					<DocsPageHeader mix={[raw({ marginBlockEnd: "0.75rem" })]}>
						<DocsPageHeader.Crumbs aria-label={t("docs.nav.crumbs")}>
							<DocsPageHeader.Crumb href={routes.docs.index.href()}>
								{t("docs.eyebrow")}
							</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb>{sectionTitle(t, page.section)}</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb current>{title}</DocsPageHeader.Crumb>
						</DocsPageHeader.Crumbs>
						<DocsPageHeader.Title>
							<a
								href={path}
								mix={[
									mf("p-name", "u-url", "u-uid"),
									fg("neutral.emphasis"),
									textDecoration("none"),
								]}
							>
								{title}
							</a>
						</DocsPageHeader.Title>
						<DocsPageHeader.Description>
							<span mix={[mf("p-summary")]}>{description}</span>
						</DocsPageHeader.Description>
						{page.plan ? <PlanRequirement intl={ctx.intl} plan={page.plan} /> : null}
					</DocsPageHeader>
					<p mix={[mf("p-author", "h-card"), m(0), text("sm"), fg("neutral.muted")]}>
						<a
							href={PUBLISHER.url}
							rel="author"
							mix={[mf("p-name", "u-url", "u-uid"), fg("neutral.muted")]}
						>
							{t("landing.footer.publisher")}
						</a>
						<data mix={[mf("u-photo")]} value={PUBLISHER.photo} />
					</p>
					<div mix={[mf("e-content"), docsProse()]}>
						<Body t={t} figures={docsFigures(ctx.locale)} locale={ctx.locale} />
					</div>
					<PageEnd t={t} intl={ctx.intl} page={page} />
				</article>
			</DocsLayout>
		</DocumentLayout>,
	);
});

/** The support form, told which help page the reader was on when they gave up. */
function supportHref(slug: string): string {
	return `${routes.support.index.href()}?${new URLSearchParams({ [SUPPORT_FROM_PARAM]: slug })}`;
}

/** The fixed sentence under a gated page's title, its plan names linked to the plan table. */
function PlanRequirement(handle: Handle<{ intl: I18n; plan: "paid" | "premium" }>) {
	return () => (
		<PlanNotice>
			<Trans
				intl={handle.props.intl}
				i18nKey={`docs.page.${handle.props.plan}`}
				components={{ link: <a href={docHref("plans")}>{""}</a> }}
			/>
		</PlanNotice>
	);
}

namespace PageEnd {
	export interface Props {
		t: LandingTranslate;
		intl: I18n;
		page: DocPage;
	}
}

/**
 * Where every help page's article ends: a person to write to, then the hand-picked pages
 * that follow from this one, so the last thing in the article is a way forward.
 */
function PageEnd(handle: Handle<PageEnd.Props>) {
	return () => {
		let { intl, page, t } = handle.props;
		let next = page.next.filter((slug) => findDocPage(slug)).map((slug) => pageLink(t, slug));

		return (
			<div data-slot="docs-page-end" mix={[raw({ display: "grid", gap: "2.5rem" })]}>
				<Callout kind="note">
					<Callout.Title>{t("docs.page.stuck.title")}</Callout.Title>
					<p>
						<Trans
							intl={intl}
							i18nKey="docs.page.stuck.body"
							components={{ link: <a href={supportHref(page.slug)}>{""}</a> }}
						/>
					</p>
				</Callout>

				{next.length > 0 ? (
					<NextSteps aria-labelledby="up-next">
						<NextSteps.Title id="up-next" level={2}>
							{t("docs.page.next")}
						</NextSteps.Title>
						<NextSteps.List>
							{next.map((link) => (
								<NextSteps.Item key={link.href}>
									<NextSteps.Link href={link.href}>
										<NextSteps.LinkTitle>{link.title}</NextSteps.LinkTitle>
										<NextSteps.Description>{link.description}</NextSteps.Description>
									</NextSteps.Link>
								</NextSteps.Item>
							))}
						</NextSteps.List>
					</NextSteps>
				) : null}
			</div>
		);
	};
}
