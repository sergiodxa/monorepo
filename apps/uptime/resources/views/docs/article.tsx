/**
 * A documentation page around its own text: the trail, title, lead, notice and page actions over
 * it, and under it the pages to read next, the way to a person and the question of whether it
 * helped. The text itself arrives rendered, as the page's children.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { MicroTime, mf } from "@sdxc/microformats/ui";
import { border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { text, textDecoration, weight } from "@sdxc/u/typography";
import { Alert, Typeset } from "@sdxc/ui";
import { DocsFeedback, DocsPageHeader, NextSteps, PageActions, PlanNotice } from "@sdxc/ui/docs";

import type { DocEntry, DocFrontmatter } from "~/app/services/docs-format";

import SiteOwnerCard from "~/resources/components/site-owner-card";
import { supportHref } from "~/resources/layouts/docs";
import routes from "~/routes/web";

/** The page's Markdown twin, which its actions copy and link, is served at its path plus this. */
const MARKDOWN_SUFFIX = ".md";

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

namespace DocsArticleView {
	export interface Props {
		frontmatter: DocFrontmatter;
		/** The page's path on the site. */
		path: string;
		/** The page's absolute address, which an assistant is handed. */
		url: string;
		/** Whether the reader just answered the page's question, which it thanks them for. */
		feedbackSent: boolean;
		t: Translate;
		/** The page's rendered Markdown. */
		children: RemixNode;
	}
}

/** Renders the page as the dated entry a feed reader can parse. */
export default function DocsArticleView(handle: Handle<DocsArticleView.Props>) {
	return () => {
		let { children, feedbackSent, frontmatter, path, t, url } = handle.props;
		let section = frontmatter.section.title;
		let updatedAt = frontmatter.lastUpdated
			? new Date(`${frontmatter.lastUpdated}T00:00:00.000Z`)
			: null;

		return (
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
										href={path}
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
									href={path}
									mix={[mf("u-url", "u-uid"), fg("neutral.muted"), textDecoration("none")]}
								>
									{frontmatter.title}
								</a>
							)}
							<SiteOwnerCard property="p-author" />
						</span>
						<PageActions>
							<PageActions.Copy
								href={`${path}${MARKDOWN_SUFFIX}`}
								copied={t("docs.actions.copied")}
								failed={t("docs.actions.failed")}
							>
								{t("docs.actions.copy")}
							</PageActions.Copy>
							<PageActions.More aria-label={t("docs.actions.more")} />
							<PageActions.Menu aria-label={t("docs.actions.more")}>
								{pageLinks(t, url).map((link) => (
									<PageActions.Link
										key={link.href}
										href={link.href}
										{...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
									>
										<PageActions.LinkText>
											<PageActions.LinkTitle>{link.label}</PageActions.LinkTitle>
											<PageActions.LinkDescription>{link.description}</PageActions.LinkDescription>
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
					<Typeset preset="docs">{children}</Typeset>
				</div>
			</article>
		);
	};
}

/** What follows a page's text: where to go next, when it names any, and how to reach a person. */
export function DocsArticleEnd(handle: Handle<{ path: string; next: DocEntry[]; t: Translate }>) {
	return () => {
		let { next, path, t } = handle.props;

		return (
			<>
				{next.length > 0 ? (
					<NextSteps aria-labelledby="up-next">
						<NextSteps.Title id="up-next">{t("docs.next.title")}</NextSteps.Title>
						<NextSteps.List>
							{next.map((doc) => (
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
						<a href={supportHref(path)} mix={[fg("brand"), weight("medium")]}>
							{t("docs.questions.link")}
						</a>
					</p>
				</aside>
			</>
		);
	};
}

/** The question every page closes on, which a reader who answered sees as a thank you. */
export function DocsArticleFeedback(handle: Handle<{ path: string; sent: boolean; t: Translate }>) {
	return () => {
		let { path, sent, t } = handle.props;

		return (
			<DocsFeedback
				id="docs-feedback"
				mix={[raw({ scrollMarginBlockStart: "var(--ui-docs-scroll-margin)" })]}
				state={sent ? "sent" : "idle"}
			>
				<DocsFeedback.Thanks>{t("docs.feedback.thanks")}</DocsFeedback.Thanks>
				<DocsFeedback.Form action={routes.docs.feedback.href()} page={path}>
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
		);
	};
}
