/**
 * The help's front page: the questions people arrive with most, the first guides a new reader
 * needs, and every section with how many guides it holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { DocsHub } from "@sdxc/ui/docs";

import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";
import type { DocSlug } from "~/resources/docs/registry";

import {
	DOC_PAGES,
	DOC_SECTIONS,
	docHref,
	pageLink,
	pageTitle,
	sectionDescription,
	sectionTitle,
} from "~/resources/docs/registry";

/** The first pages a new reader needs, drawn larger than the rest. */
const START_SLUGS: DocSlug[] = ["getting-started", "import-opml"];

/** The questions people arrive with most, as chips under the title. */
const TOPIC_SLUGS: DocSlug[] = [
	"reading",
	"search",
	"folders",
	"notifications",
	"plans",
	"export",
	"feed-not-updating",
];

export namespace HelpHub {
	export interface Props {
		t: LandingTranslate;
	}
}

/** Renders the hub, each count read from the pages the registry holds. */
export default function HelpHub(handle: Handle<HelpHub.Props>) {
	return () => {
		let { t } = handle.props;
		let start = START_SLUGS.map((slug) => pageLink(t, slug));

		let topics = TOPIC_SLUGS.map((slug) => ({ title: pageTitle(t, slug), href: docHref(slug) }));

		let sections = DOC_SECTIONS.flatMap((key) => {
			let pages = DOC_PAGES.filter((page) => page.section === key);
			let first = pages[0];
			if (!first) return [];
			return [
				{
					title: sectionTitle(t, key),
					href: docHref(first.slug),
					description: sectionDescription(t, key),
					count: pages.length,
				},
			];
		});

		return (
			<DocsHub>
				<DocsHub.Header>
					<DocsHub.Intro>
						<DocsHub.Eyebrow>{t("docs.eyebrow")}</DocsHub.Eyebrow>
						<DocsHub.Title>{t("docs.hub.title")}</DocsHub.Title>
						<DocsHub.Lead>{t("docs.hub.lead")}</DocsHub.Lead>
					</DocsHub.Intro>
					<DocsHub.Topics aria-label={t("docs.hub.topics")}>
						{topics.map((topic) => (
							<DocsHub.Topic key={topic.href} href={topic.href}>
								{topic.title}
							</DocsHub.Topic>
						))}
					</DocsHub.Topics>
				</DocsHub.Header>
				<DocsHub.Block kind="start">
					<DocsHub.BlockTitle>{t("docs.hub.start")}</DocsHub.BlockTitle>
					<DocsHub.List>
						{start.map((item) => (
							<DocsHub.Card key={item.href} href={item.href}>
								<DocsHub.CardTitle>{item.title}</DocsHub.CardTitle>
								<DocsHub.CardDescription>{item.description}</DocsHub.CardDescription>
							</DocsHub.Card>
						))}
					</DocsHub.List>
				</DocsHub.Block>
				<DocsHub.Block kind="sections">
					<DocsHub.BlockTitle>{t("docs.hub.sections")}</DocsHub.BlockTitle>
					<DocsHub.List>
						{sections.map((section) => (
							<DocsHub.Card key={section.href} href={section.href}>
								<DocsHub.CardTitle>{section.title}</DocsHub.CardTitle>
								<DocsHub.CardDescription>{section.description}</DocsHub.CardDescription>
								<DocsHub.CardCount>
									{t("docs.hub.guides", { count: section.count })}
								</DocsHub.CardCount>
							</DocsHub.Card>
						))}
					</DocsHub.List>
				</DocsHub.Block>
			</DocsHub>
		);
	};
}
