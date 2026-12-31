/**
 * The help centre's front page: a question with its search field, the first tasks a new team
 * takes in order, every section with what it covers, and the guides readers open most.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { DocsHub } from "@sdxc/ui/docs";

import type { DocSection, DocEntry } from "~/app/services/docs-format";
import type { MockupArea } from "~/resources/components/marketing/product-mockups";

import DocsSearchForm from "~/resources/components/docs-search-form";
import ProductMockup from "~/resources/components/marketing/product-mockups";
import routes from "~/routes/web";

/** Each section's one-line summary, keyed by the title its docs file it under. */
function sectionDescriptions(t: Translate): Readonly<Record<string, string>> {
	return {
		"Getting Started": t("docs.hub.sections.gettingStarted"),
		Guides: t("docs.hub.sections.guides"),
		"Fix a problem": t("docs.hub.sections.troubleshooting"),
		Concepts: t("docs.hub.sections.concepts"),
		"Team & Settings": t("docs.hub.sections.team"),
		"API Reference": t("docs.hub.sections.api"),
		"API Resources": t("docs.hub.sections.apiResources"),
	};
}

/** The topic chips under the search field: the areas most questions are about. */
function topics(t: Translate): Array<{ title: string; href: string }> {
	return [
		{ title: t("docs.hub.topics.monitors"), href: "/docs/concepts/monitors" },
		{ title: t("docs.hub.topics.alerts"), href: "/docs/concepts/alerts" },
		{ title: t("docs.hub.topics.statusPages"), href: "/docs/concepts/status-pages" },
		{
			title: t("docs.hub.topics.troubleshooting"),
			href: "/docs/troubleshooting/not-receiving-alerts",
		},
		{ title: t("docs.hub.topics.api"), href: "/docs/api/overview" },
	];
}

/** A section's card links to its first page, so the card opens the section where it starts. */
function sectionHref(section: DocSection): string {
	return section.docs[0]?.path ?? routes.docs.index.href();
}

/** A guide readers open often, with the screen it walks through. */
export interface PopularGuide {
	doc: DocEntry;
	area: MockupArea;
}

namespace DocsHubView {
	export interface Props {
		sections: DocSection[];
		/** The first tasks, in the order a new team takes them. */
		start: DocEntry[];
		popular: PopularGuide[];
		t: Translate;
	}
}

/** Renders the hub, leaving out any block that has nothing to list. */
export default function DocsHubView(handle: Handle<DocsHubView.Props>) {
	return () => {
		let { popular, sections, start, t } = handle.props;
		let descriptions = sectionDescriptions(t);

		return (
			<DocsHub>
				<DocsHub.Header>
					<DocsHub.Intro>
						<DocsHub.Eyebrow>{t("docs.hub.eyebrow")}</DocsHub.Eyebrow>
						<DocsHub.Title>{t("docs.hub.title")}</DocsHub.Title>
						<DocsHub.Lead>{t("docs.hub.description")}</DocsHub.Lead>
					</DocsHub.Intro>
					<DocsHub.Search>
						<DocsSearchForm
							label={t("docs.search.label")}
							placeholder={t("docs.search.placeholder")}
							submit={t("docs.search.submit")}
						/>
					</DocsHub.Search>
					<DocsHub.Topics aria-label={t("docs.hub.topicsTitle")}>
						{topics(t).map((topic) => (
							<DocsHub.Topic key={topic.href} href={topic.href}>
								{topic.title}
							</DocsHub.Topic>
						))}
					</DocsHub.Topics>
				</DocsHub.Header>
				{start.length > 0 ? (
					<DocsHub.Block kind="start">
						<DocsHub.BlockTitle>{t("docs.hub.start")}</DocsHub.BlockTitle>
						<DocsHub.List>
							{start.map((doc, index) => (
								<DocsHub.Card key={doc.path} href={doc.path}>
									<DocsHub.CardEyebrow>
										{t("docs.hub.step", { number: index + 1 })}
									</DocsHub.CardEyebrow>
									<DocsHub.CardTitle>{doc.frontmatter.title}</DocsHub.CardTitle>
									<DocsHub.CardDescription>{doc.frontmatter.description}</DocsHub.CardDescription>
								</DocsHub.Card>
							))}
						</DocsHub.List>
					</DocsHub.Block>
				) : null}
				{sections.length > 0 ? (
					<DocsHub.Block kind="sections">
						<DocsHub.BlockTitle>{t("docs.hub.sectionsTitle")}</DocsHub.BlockTitle>
						<DocsHub.List>
							{sections.map((section) => (
								<DocsHub.Card key={section.title} href={sectionHref(section)}>
									<DocsHub.CardTitle>{section.title}</DocsHub.CardTitle>
									<DocsHub.CardDescription>
										{descriptions[section.title] ?? ""}
									</DocsHub.CardDescription>
									<DocsHub.CardCount>
										{t("docs.hub.count", { count: section.docs.length })}
									</DocsHub.CardCount>
								</DocsHub.Card>
							))}
						</DocsHub.List>
					</DocsHub.Block>
				) : null}
				{popular.length > 0 ? (
					<DocsHub.Block kind="popular">
						<DocsHub.BlockTitle>{t("docs.hub.popular")}</DocsHub.BlockTitle>
						<DocsHub.List>
							{popular.map(({ doc, area }) => (
								<DocsHub.Card key={doc.path} href={doc.path}>
									<DocsHub.CardImage>
										<div aria-hidden="true" inert mix={[raw({ pointerEvents: "none" })]}>
											<ProductMockup area={area} t={t} />
										</div>
									</DocsHub.CardImage>
									<DocsHub.CardTitle>{doc.frontmatter.title}</DocsHub.CardTitle>
								</DocsHub.Card>
							))}
						</DocsHub.List>
					</DocsHub.Block>
				) : null}
			</DocsHub>
		);
	};
}
