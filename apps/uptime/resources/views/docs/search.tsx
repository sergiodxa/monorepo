/**
 * The answers to a reader's question, best first, each labelled by kind and linked to the section
 * that matched. With no match, or no question yet, it offers the pages most readers want.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { listStyle, raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { m, mbs, p } from "@sdxc/u/size";
import { focusVisible, hover } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";
import { Badge, Highlight } from "@sdxc/ui";
import { DocsPageHeader, NextSteps } from "@sdxc/ui/docs";

import type { DocKind } from "~/app/services/docs";
import type { DocEntry } from "~/app/services/docs-format";
import type { DocsSearchResult } from "~/app/services/docs-search";

import DocsSearchForm from "~/resources/components/docs-search-form";
import { supportHref } from "~/resources/layouts/docs";
import routes from "~/routes/web";

/** Each kind's translated badge. */
function kindLabels(t: Translate): Record<DocKind, string> {
	return {
		guide: t("docs.search.kinds.guide"),
		troubleshooting: t("docs.search.kinds.troubleshooting"),
		concept: t("docs.search.kinds.concept"),
		reference: t("docs.search.kinds.reference"),
	};
}

namespace DocsSearchView {
	export interface Props {
		/** The question as asked, empty before there is one. */
		query: string;
		results: DocsSearchResult[];
		/** The pages offered when there is no answer to show. */
		popular: DocEntry[];
		t: Translate;
	}
}

/** Renders the field with the question still in it, then its answers or the popular pages. */
export default function DocsSearchView(handle: Handle<DocsSearchView.Props>) {
	return () => {
		let { popular, query, results, t } = handle.props;
		let kinds = kindLabels(t);
		let asked = query !== "";

		return (
			<>
				{" "}
				<DocsPageHeader>
					<DocsPageHeader.Crumbs aria-label={t("app.layout.breadcrumbs.label")}>
						<DocsPageHeader.Crumb href={routes.docs.index.href()}>
							{t("docs.shell.root")}
						</DocsPageHeader.Crumb>
						<DocsPageHeader.Crumb current>{t("docs.search.title")}</DocsPageHeader.Crumb>
					</DocsPageHeader.Crumbs>
					<DocsPageHeader.Title>
						{asked ? t("docs.search.resultsFor", { query }) : t("docs.search.title")}
					</DocsPageHeader.Title>
				</DocsPageHeader>
				<DocsSearchForm
					label={t("docs.search.label")}
					placeholder={t("docs.search.placeholder")}
					submit={t("docs.search.submit")}
					query={query}
				/>
				{results.length > 0 ? (
					<ol
						aria-label={t("docs.search.results")}
						mix={[vstack({ gap: 3 }), m("2rem", 0, 0, 0), p(0), listStyle("none")]}
					>
						{results.map((result) => (
							<li key={result.href}>
								<a
									href={result.href}
									mix={[
										vstack({ gap: 1.5 }),
										p(4),
										rounded("lg"),
										border({ color: "neutral.border", width: 1, style: "solid" }),
										raw({ textDecoration: "none" }),
										hover(border({ color: "brand.border", width: 1, style: "solid" })),
										focusVisible(
											raw({ outline: "2px solid var(--ui-brand-solid)", outlineOffset: "2px" }),
										),
									]}
								>
									<span mix={[hstack({ gap: 2, align: "center" }), raw({ flexWrap: "wrap" })]}>
										<Badge
											variant="secondary"
											color={result.kind === "troubleshooting" ? "warning" : "neutral"}
										>
											{kinds[result.kind]}
										</Badge>
										<span mix={[text("base"), weight("semibold"), fg("neutral.emphasis")]}>
											<Highlight segments={result.title} />
										</span>
									</span>
									{result.section ? (
										<span mix={[text("sm"), weight("medium"), fg("neutral")]}>
											{result.section}
										</span>
									) : null}
									<span mix={[text("sm"), fg("neutral.muted"), raw({ lineHeight: 1.6 })]}>
										<Highlight segments={result.snippet} />
									</span>
								</a>
							</li>
						))}
					</ol>
				) : null}
				{asked && results.length === 0 ? (
					<div role="status" mix={[vstack({ gap: 2 }), m("2rem", 0, 0, 0)]}>
						<p mix={[m(0), text("base"), weight("semibold"), fg("neutral.emphasis")]}>
							{t("docs.search.empty", { query })}
						</p>
						<p mix={[m(0), text("sm"), fg("neutral")]}>{t("docs.search.emptyHint")}</p>
					</div>
				) : null}
				{results.length === 0 ? (
					<NextSteps aria-labelledby="popular" mix={[mbs(8)]}>
						<NextSteps.Title id="popular">{t("docs.search.popular")}</NextSteps.Title>
						<NextSteps.List>
							{popular.map((doc) => (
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
				<p mix={[m("2.5rem", 0, 0, 0), text("sm"), fg("neutral")]}>
					{t("docs.search.contact")}{" "}
					<a href={supportHref(routes.docs.search.href())} mix={[fg("brand"), weight("medium")]}>
						{t("docs.questions.link")}
					</a>
				</p>
			</>
		);
	};
}
