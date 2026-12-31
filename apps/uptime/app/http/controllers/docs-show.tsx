/**
 * `/docs/*slug` serves one documentation page, and `/docs/*slug.md` its Markdown twin. Its
 * frontmatter supplies the title, lead, notice, last-updated date and curated next pages,
 * so a doc carries its own chrome; the shell adds feedback, a route to support and the pager.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { TableOfContents } from "@sdxc/ui";

import { highlight } from "@sdxc/highlight/markdown";
import { redirect } from "@sdxc/http/response";
import { Markdown } from "@sdxc/markdown";
import { toPlainText } from "@sdxc/markdown/plain";
import { headings } from "@sdxc/markdown/plugin/headings";
import { toRemix } from "@sdxc/markdown/remix";
import { MicroTime, mf } from "@sdxc/microformats/ui";
import { isFailure } from "@sdxc/result";
import { border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { text, textDecoration, weight } from "@sdxc/u/typography";
import { Alert, Typeset } from "@sdxc/ui";
import {
	DocsFeedback,
	DocsNotFound,
	DocsPageHeader,
	findNeighbours,
	NextSteps,
	PageActions,
	PlanNotice,
	readCodeTabsCookie,
} from "@sdxc/ui/docs";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import { expandReference, operationReferences } from "~/app/http/openapi/reference";
import { docPageSchema, SEO } from "~/app/initializers/seo";
import { apiProblems } from "~/app/services/api/problems";
import { findDoc, getDocLoader, listDocs } from "~/app/services/docs";
import { endpointSections } from "~/app/services/docs-api";
import { MARKDOWN_OPTIONS, toDocsTree } from "~/app/services/docs-format";
import { apiReferenceComponents } from "~/resources/components/docs-api-reference";
import { docsMarkdownComponents } from "~/resources/components/docs-markdown";
import DocsSearchForm from "~/resources/components/docs-search-form";
import SiteOwnerCard from "~/resources/components/site-owner-card";
import DocsLayout, { buildDocsLabels, supportHref } from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import { buildMarketingChrome } from "~/resources/layouts/marketing";
import routes from "~/routes/web";

/** The slug prefix of the API resource pages, which lay each endpoint out in two columns. */
const API_RESOURCES = "api/resources/";

/** The suffix that asks for a page's Markdown source instead of its HTML. */
const MARKDOWN_SUFFIX = ".md";

/** The pages a reader who missed is offered, in this order; a path no doc serves is skipped. */
const POPULAR_PATHS = [
	"/docs/quickstart",
	"/docs/guides/add-a-monitor",
	"/docs/guides/choose-who-gets-alerted",
	"/docs/troubleshooting/not-receiving-alerts",
];

/** Old doc paths and the page that now answers them, so a saved link keeps working. */
const MOVED: Readonly<Record<string, string>> = { overview: "/docs" };

/**
 * Whether `slug` is the path of an API problem `type`, which the API sends as an absolute
 * URL under `/docs/api/errors/`, so a developer following one lands on the error reference.
 */
function isProblemType(slug: string): boolean {
	return apiProblems.entries().some((entry) => new URL(entry.type).pathname === `/docs/${slug}`);
}

/**
 * GET /docs/*slug — an individual documentation page. Falls back to the shared docs
 * description when frontmatter omits one; a `?feedback=sent` query thanks the reader under
 * the page header, where the reloaded page opens, and in place of the feedback form.
 */
export default createAction(routes.docs.show, async (ctx) => {
	let { slug: requested } = s.parse(s.object({ slug: s.string() }), ctx.params);
	let twin = requested.endsWith(MARKDOWN_SUFFIX);
	let slug = twin ? requested.slice(0, -MARKDOWN_SUFFIX.length) : requested;
	let t = ctx.intl.t;
	let sections = await listDocs();
	let isSignedIn = getViewer() !== null;
	let activePath = routes.docs.show.href({ slug });
	let chrome = buildMarketingChrome(t);
	let labels = buildDocsLabels(t);
	let tree = toDocsTree(sections, labels.nav);

	/**
	 * The 404 page for an unknown slug or an unparseable doc: a search already filled in
	 * from the missing path and the pages most readers want, kept out of the search index.
	 */
	let renderNotFound = () => {
		let popular = POPULAR_PATHS.flatMap((path) => findDoc(sections, path) ?? []);
		return ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title={`${t("docs.error.notFoundTitle")} | ${t("docs.meta.title")}`}
				locale={ctx.locale}
			>
				<DocsLayout
					isSignedIn={isSignedIn}
					chrome={chrome}
					sections={sections}
					activePath={activePath}
					labels={labels}
				>
					<DocsNotFound>
						<DocsNotFound.Header>
							<DocsNotFound.Eyebrow>{t("docs.notFound.eyebrow")}</DocsNotFound.Eyebrow>
							<DocsNotFound.Title>{t("docs.error.notFoundTitle")}</DocsNotFound.Title>
							<DocsNotFound.Body>{t("docs.error.notFoundDescription")}</DocsNotFound.Body>
							<DocsNotFound.Path>{activePath}</DocsNotFound.Path>
						</DocsNotFound.Header>
						<DocsNotFound.Search>
							<DocsSearchForm
								label={t("docs.search.label")}
								placeholder={t("docs.search.placeholder")}
								submit={t("docs.search.submit")}
								query={slug.split("/").at(-1)?.replace(/[-_]+/g, " ")}
							/>
						</DocsNotFound.Search>
						{popular.length > 0 ? (
							<DocsNotFound.Links>
								<DocsNotFound.LinksTitle>{t("docs.notFound.links")}</DocsNotFound.LinksTitle>
								<DocsNotFound.List>
									{popular.map((doc) => (
										<DocsNotFound.Link key={doc.path} href={doc.path}>
											<DocsNotFound.LinkTitle>{doc.frontmatter.title}</DocsNotFound.LinkTitle>
											{doc.frontmatter.description ? (
												<DocsNotFound.LinkDescription>
													{doc.frontmatter.description}
												</DocsNotFound.LinkDescription>
											) : null}
										</DocsNotFound.Link>
									))}
								</DocsNotFound.List>
							</DocsNotFound.Links>
						) : null}
					</DocsNotFound>
				</DocsLayout>
			</DocumentLayout>,
			{ status: 404 },
		);
	};

	if (isProblemType(slug)) return redirect(routes.docs.show.href({ slug: "api/errors" }));
	let moved = MOVED[slug];
	if (moved) return redirect(moved, { status: redirect.Status.Permanent });

	let docLoader = getDocLoader(slug);
	if (!docLoader) return renderNotFound();

	let source = await docLoader.loader();

	/**
	 * An API reference page names the operations whose scope, errors and schemas the
	 * OpenAPI document renders into it. A placeholder naming no operation is logged and
	 * the page renders its prose alone, since the rest of the page still holds.
	 */
	let reference = slug.startsWith(API_RESOURCES);
	let expanded = expandReference(source, twin || !reference ? "markdown" : "tags");
	if (isFailure(expanded)) {
		ctx.log.warn("docs.reference_failed", {
			file: docLoader.path,
			message: expanded.error.message,
		});
	}
	let content = isFailure(expanded) ? source : expanded.data;

	if (twin) {
		return new Response(content, {
			headers: { "Content-Type": "text/markdown; charset=utf-8" },
		});
	}

	let parsed = Markdown.parse(content, MARKDOWN_OPTIONS);
	if (isFailure(parsed)) {
		ctx.log.warn("docs.parse_failed", {
			file: docLoader.path,
			line: parsed.error.position?.start.line ?? null,
			message: parsed.error.message,
		});
		return renderNotFound();
	}

	let { document, frontmatter } = parsed.data;

	/**
	 * Every heading gets an id first, so the "On this page" links have targets even when
	 * the painter below gives up; token colors are decoration, so a painter that fails
	 * costs the page its highlighting and keeps its prose, with the line it stood on logged.
	 */
	let anchored = Markdown.walk(document, headings());
	let outlined = isFailure(anchored) ? document : anchored.data;
	let painted = Markdown.walk(outlined, highlight);
	if (isFailure(painted)) {
		ctx.log.warn("docs.highlight_failed", {
			file: docLoader.path,
			line: painted.error.position?.start.line ?? null,
			message: painted.error.message,
		});
	}

	let paintedBody = isFailure(painted) ? outlined : painted.data;
	let body = reference ? endpointSections(paintedBody) : paintedBody;
	let anchors = outlineOf(outlined).filter((item) => !reference || item.level === 2);
	let section = frontmatter.section.title;
	let { previous, next } = findNeighbours(tree, activePath, { boundary: "section" });
	let upNext = (frontmatter.next ?? []).flatMap((path) => findDoc(sections, path) ?? []);
	let feedbackSent = ctx.url.searchParams.get("feedback") === "sent";
	let updatedAt = frontmatter.lastUpdated
		? new Date(`${frontmatter.lastUpdated}T00:00:00.000Z`)
		: null;
	let description = frontmatter.description || t("docs.meta.description");

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={`${frontmatter.title} | ${t("docs.meta.title")}`}
			locale={ctx.locale}
			seo={{
				description,
				canonical: SEO.canonical(ctx.url),
				og: { type: "article" },
				schema: frontmatter.lastUpdated
					? docPageSchema({
							title: frontmatter.title,
							description,
							url: ctx.url,
							rootLabel: t("docs.shell.root"),
							section,
							updated: frontmatter.lastUpdated,
							keywords: frontmatter.keywords,
						})
					: SEO.schema.webPage({
							name: frontmatter.title,
							description,
							url: ctx.url.href,
							inLanguage: "en",
						}),
			}}
		>
			<DocsLayout
				isSignedIn={isSignedIn}
				chrome={chrome}
				sections={sections}
				activePath={activePath}
				labels={labels}
				anchors={anchors}
				previous={previous}
				next={next}
				section={section}
				wide={reference}
				footer={
					<DocsFeedback
						id="docs-feedback"
						mix={[raw({ scrollMarginBlockStart: "var(--ui-docs-scroll-margin)" })]}
						state={feedbackSent ? "sent" : "idle"}
					>
						<DocsFeedback.Thanks>{t("docs.feedback.thanks")}</DocsFeedback.Thanks>
						<DocsFeedback.Form action={routes.docs.feedback.href()} page={activePath}>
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
				}
				pageEnd={
					<>
						{upNext.length > 0 ? (
							<NextSteps aria-labelledby="up-next">
								<NextSteps.Title id="up-next">{t("docs.next.title")}</NextSteps.Title>
								<NextSteps.List>
									{upNext.map((doc) => (
										<NextSteps.Item key={doc.path}>
											<NextSteps.Link href={doc.path}>
												<NextSteps.LinkTitle>{doc.frontmatter.title}</NextSteps.LinkTitle>
												<NextSteps.Description>{doc.frontmatter.description}</NextSteps.Description>
											</NextSteps.Link>
										</NextSteps.Item>
									))}
								</NextSteps.List>
							</NextSteps>
						) : null}

						<aside
							aria-labelledby="docs-questions"
							mix={[
								vstack({ gap: 2 }),
								p(5),
								rounded("lg"),
								border({ color: "neutral.border", width: 1, style: "solid" }),
							]}
						>
							<h2
								id="docs-questions"
								mix={[m(0), text("base"), weight("semibold"), fg("neutral.emphasis")]}
							>
								{t("docs.questions.title")}
							</h2>
							<p mix={[m(0), text("sm"), fg("neutral")]}>
								{t("docs.questions.body")}{" "}
								<a href={supportHref(activePath)} mix={[fg("brand"), weight("medium")]}>
									{t("docs.questions.link")}
								</a>
							</p>
						</aside>
					</>
				}
			>
				<article mix={[mf("h-entry")]}>
					<data mix={[mf("p-name")]} value={frontmatter.title} />
					<DocsPageHeader>
						<DocsPageHeader.Crumbs aria-label={t("app.layout.breadcrumbs.label")}>
							<DocsPageHeader.Crumb href={routes.docs.index.href()}>
								{t("docs.shell.root")}
							</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb>{section}</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb current>{frontmatter.title}</DocsPageHeader.Crumb>
						</DocsPageHeader.Crumbs>
						<DocsPageHeader.Title>{frontmatter.title}</DocsPageHeader.Title>
						{frontmatter.description ? (
							<DocsPageHeader.Description>{frontmatter.description}</DocsPageHeader.Description>
						) : null}
						{frontmatter.notice ? <PlanNotice>{frontmatter.notice}</PlanNotice> : null}
						<DocsPageHeader.Meta>
							<span>
								{updatedAt ? (
									<>
										{t("docs.shell.updated")}{" "}
										<a
											href={activePath}
											mix={[mf("u-url", "u-uid"), fg("neutral.muted"), textDecoration("none")]}
										>
											<MicroTime property="dt-updated" value={updatedAt}>
												{frontmatter.lastUpdated}
											</MicroTime>
										</a>
										{" · "}
									</>
								) : (
									<a
										href={activePath}
										mix={[mf("u-url", "u-uid"), fg("neutral.muted"), textDecoration("none")]}
									>
										{frontmatter.title}
									</a>
								)}
								<SiteOwnerCard property="p-author" />
							</span>
							<PageActions>
								<PageActions.Copy
									href={`${activePath}${MARKDOWN_SUFFIX}`}
									copied={t("docs.actions.copied")}
									failed={t("docs.actions.failed")}
								>
									{t("docs.actions.copy")}
								</PageActions.Copy>
								<PageActions.More aria-label={t("docs.actions.more")} />
								<PageActions.Menu aria-label={t("docs.actions.more")}>
									{pageLinks(t, `${ctx.url.origin}${activePath}`).map((link) => (
										<PageActions.Link
											key={link.href}
											href={link.href}
											{...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
										>
											<PageActions.LinkText>
												<PageActions.LinkTitle>{link.label}</PageActions.LinkTitle>
												<PageActions.LinkDescription>
													{link.description}
												</PageActions.LinkDescription>
											</PageActions.LinkText>
										</PageActions.Link>
									))}
								</PageActions.Menu>
							</PageActions>
						</DocsPageHeader.Meta>
					</DocsPageHeader>

					{feedbackSent ? (
						<Alert color="success" live="polite" mix={[m(0, 0, "2rem", 0)]}>
							<Alert.Content>
								<Alert.Description>{t("docs.feedback.thanks")}</Alert.Description>
							</Alert.Content>
						</Alert>
					) : null}

					<div mix={[mf("e-content")]}>
						<Typeset preset="docs">
							{toRemix(body, {
								components: {
									...docsMarkdownComponents({
										copy: t("docs.code.copy"),
										copied: t("docs.code.copied"),
										alerts: {
											note: t("docs.alerts.note"),
											tip: t("docs.alerts.tip"),
											important: t("docs.alerts.important"),
											warning: t("docs.alerts.warning"),
											caution: t("docs.alerts.caution"),
										},
										t,
									}),
									...(reference
										? apiReferenceComponents({
												t,
												operations: operationReferences(),
												language: readCodeTabsCookie(
													ctx.request.headers.get("Cookie"),
													"api-language",
												),
											})
										: {}),
								},
							})}
						</Typeset>
					</div>
				</article>
			</DocsLayout>
		</DocumentLayout>,
	);
});

/**
 * The page's outline in reading order: every `h2` and `h3` with an id, and each step of a
 * procedure, whose title is drawn as a heading at the step's own anchor.
 */
function outlineOf(document: Markdown.Document): TableOfContents.Item[] {
	let items: TableOfContents.Item[] = [];
	let visit = (nodes: readonly Markdown.Node[]) => {
		for (let node of nodes) {
			if (node.type === "heading") {
				let { id } = node.attributes;
				if (typeof id === "string" && (node.level === 2 || node.level === 3)) {
					items.push({ id, text: toPlainText(node), level: node.level });
				}
				continue;
			}
			if (node.type !== "tag") continue;
			if (node.name === "step") {
				let { id, title } = node.attributes;
				if (typeof id === "string" && typeof title === "string") {
					items.push({ id, text: title, level: 2 });
				}
				continue;
			}
			if (node.name === "steps") visit(node.children);
		}
	};
	visit(document.children);
	return items;
}

/** One place the page's menu takes it, with the line saying what it does there. */
interface PageLink {
	label: string;
	description: string;
	href: string;
	/** Opens in a new tab, for a destination on another site. */
	external?: boolean;
}

/**
 * The page's menu beside "Copy page": its Markdown source, and the page handed to an
 * assistant that can answer a question about it.
 */
function pageLinks(t: Translate, url: string): PageLink[] {
	let prompt = encodeURIComponent(t("docs.actions.prompt", { url }));
	return [
		{
			label: t("docs.actions.markdown"),
			description: t("docs.actions.markdownDescription"),
			href: `${url}${MARKDOWN_SUFFIX}`,
		},
		{
			label: t("docs.actions.claude"),
			description: t("docs.actions.assistantDescription"),
			href: `https://claude.ai/new?q=${prompt}`,
			external: true,
		},
		{
			label: t("docs.actions.chatgpt"),
			description: t("docs.actions.assistantDescription"),
			href: `https://chatgpt.com/?q=${prompt}`,
			external: true,
		},
	];
}
