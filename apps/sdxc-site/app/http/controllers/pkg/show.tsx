/**
 * `GET /pkg/:name` — a package's entry page: a hero that is the package and where to start,
 * then a hub that routes by what its site holds — its guides, its catalogue, the guides that
 * use it and its API — then the README's sections other than the API, which has its own page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { toRemix } from "@sdxc/markdown/remix";
import { mf } from "@sdxc/microformats/ui";
import { isFailure } from "@sdxc/result";
import { fg } from "@sdxc/u/color";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { LinkButton, Typeset } from "@sdxc/ui";
import { DocsHub } from "@sdxc/ui/docs";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { Anchor } from "~/app/services/article";
import type { GuideEntry } from "~/app/services/docs";
import type { PackageSite } from "~/app/services/package-sites";

import { withBundleCache } from "~/app/http/caching";
import notFound from "~/app/http/controllers/docs-not-found";
import { represent, representNotFound } from "~/app/http/representation";
import { packageSchema, seo, trailSchema } from "~/app/initializers/seo";
import { adsDayTag } from "~/app/services/ads";
import { prepareArticle } from "~/app/services/article";
import { MARKDOWN_OPTIONS as CONTENT_OPTIONS } from "~/app/services/content";
import {
	guideHref,
	listGuides,
	listGuidesUsing,
	readEntryCopy,
	sectionGuides,
} from "~/app/services/docs";
import { listGeneratedGuides } from "~/app/services/generated-guides";
import { readHeroExample } from "~/app/services/hero-example";
import { buildPackagesNav, buildPackageSiteNav } from "~/app/services/navigation";
import { readRenderedReadme } from "~/app/services/package-readme";
import { siteMarkdown } from "~/app/services/package-site-markdown";
import {
	catalogueKinds,
	findPackageSite,
	KIND_TITLES,
	pkgHref,
	pkgMarkdownHref,
} from "~/app/services/package-sites";
import { listApplicationsUsing, listPackageGroups } from "~/app/services/packages";
import { PACKAGE_MANAGER_KEY, rememberedTab } from "~/app/services/remembered-tabs";
import { absoluteUrl } from "~/config/constants";
import ApiAnchorForward from "~/resources/components/api-anchor-forward";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import { DOCS_COMPONENTS } from "~/resources/components/markdown-components";
import PackageHero from "~/resources/components/package-hero";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

/** Where a package's source is read, which every "source" link points at. */
const SOURCE_BASE = "https://github.com/sergiodxa/monorepo/tree/main/packages/";

/** The hub's anchor, which the hero's scroll cue and the snap land on. */
const HUB_ID = "inside";

/** How many of a package's own guides the hub offers as places to start. */
const START_GUIDES = 3;

/** What each catalogue kind's hub card says it holds. */
const KIND_CARD_DESCRIPTIONS: Readonly<Record<string, string>> = {
	utilities: "Every styling utility, by the subpath it is imported from, each with live examples.",
	components: "Every component, by namespace, each with a live preview and its props.",
	mixins: "Behaviour a host element takes on through `mix`, each sketched in its tile.",
	behaviors: "Session and model classes, drawn as the state machines they are.",
	animations: "Motion factories, each running live in its tile.",
	styles: "Layout and chrome recipes, drawn as wireframes.",
	gallery: "Every icon in one grid, narrowed as you type; each opens with both ways to render it.",
};

/** A count, worded for a reader scanning the cards. */
function count(value: number, one: string, many: string): string {
	return value === 1 ? `1 ${one}` : `${value} ${many}`;
}

/** Renders the entry page, or its Markdown for a request that prefers it. */
export default createAction(routes.pkg.show, async (ctx) => {
	let { name, format } = s.parse(
		s.object({ name: s.string(), format: s.optional(s.string()) }),
		ctx.params,
	);
	let site = findPackageSite(name);
	if (site === null) {
		return await representNotFound(ctx.request, format, async () =>
			notFound(ctx, await buildPackagesNav()),
		);
	}

	return await represent(ctx.request, format, {
		html: () => renderEntry(ctx, site),
		markdown: () => siteMarkdown(site),
	});
});

/** One card of the hub: where it goes, what it covers, and its size. */
interface HubCard {
	title: string;
	href: string;
	description: string;
	count?: string;
}

/** The entry page, every part of it derived from the manifest, the guides and the README. */
async function renderEntry(ctx: AppContext, site: PackageSite) {
	let { entry, name } = site;
	let tree = await buildPackageSiteNav(site);
	let manager = rememberedTab(ctx.request.headers.get("Cookie"), PACKAGE_MANAGER_KEY);

	let sections = await listGuides(name);
	let own = sections.flatMap(sectionGuides);
	let generated = listGeneratedGuides(name);
	let using = await listGuidesUsing(name);
	let applications = listApplicationsUsing(entry.name);
	let group = listPackageGroups().find((candidate) =>
		candidate.packages.some((member) => member.directory === name),
	)?.title;

	let readme = await readRenderedReadme(entry);
	let example = (await readHeroExample(name)) ?? readme?.example ?? null;
	let copy = await renderEntryCopy(ctx, name);
	let first = own.at(0) ?? null;
	let start = own.slice(0, START_GUIDES);
	let cards = hubCards(site, sections, generated.length, using.length);

	let anchors: Anchor[] = [
		{ id: HUB_ID, text: "What's inside", level: 2 },
		...(readme?.overview.anchors ?? []),
	];
	let markdownHref = pkgMarkdownHref.site(name);
	let activePath = pkgHref.site(name);
	let canonical = seo.canonical(ctx.url);
	let facts = [
		own.length + generated.length > 0
			? count(own.length + generated.length, "guide", "guides")
			: null,
		using.length > 0
			? `${count(using.length, "guide uses", "guides use")} it beside other packages`
			: null,
		applications.length > 0 ? `used by ${applications.join(", ")}` : null,
	].filter((fact): fact is string => fact !== null);

	return await withBundleCache(
		ctx.request,
		async () => {
			let response = ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={`${entry.name} — sdxc`}
					description={entry.description}
					canonical={ctx.url.href}
					og={{ type: "article" }}
					schema={[
						packageSchema({
							name: entry.name,
							description: entry.description,
							url: canonical,
							license: entry.license,
						}),
						trailSchema([{ name: "Packages", url: pkgHref.index() }], {
							name: entry.name,
							url: canonical,
						}),
					]}
					siteFooter={false}
				>
					<DocsLayout
						tree={tree}
						filterQuery={ctx.url.searchParams.get("filter")}
						activePath={activePath}
						anchors={anchors}
						feedback={{ sent: isFeedbackSent(ctx.url) }}
						mix={mf("h-entry")}
						hero={
							<PackageHero
								group={group}
								name={entry.name}
								href={activePath}
								description={entry.description}
								example={example ?? undefined}
								packages={[entry.name, ...entry.peers]}
								manager={manager}
								markdownHref={markdownHref}
								markdownUrl={absoluteUrl(markdownHref)}
								sourceUrl={`${SOURCE_BASE}${name}`}
							>
								<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
									<LinkButton
										href={first ? guideHref(first) : pkgHref.list(name, "guides")}
										size="lg"
										color="brand"
										variant="solid"
									>
										{first ? first.frontmatter.title : "Read the guides"}
									</LinkButton>
									<LinkButton href={pkgHref.api(name)} size="lg" color="neutral" variant="outline">
										API reference
									</LinkButton>
								</div>
								{facts.length > 0 ? (
									<p mix={[m(0), text("sm"), fg("neutral")]}>{facts.join(" · ")}</p>
								) : null}
								<a href={`#${HUB_ID}`} mix={[text("sm"), fg("brand")]}>
									What's inside ↓
								</a>
							</PackageHero>
						}
					>
						<article>
							<PackageHero.Hub id={HUB_ID}>
								<div mix={[vstack({ gap: 10, align: "stretch" }), m("2rem", 0, 0, 0)]}>
									{copy ? <Typeset preset="docs">{copy}</Typeset> : null}

									<DocsHub>
										{start.length > 0 ? (
											<DocsHub.Block kind="start">
												<DocsHub.BlockTitle>Start here</DocsHub.BlockTitle>
												<DocsHub.List>
													{start.map((guide) => (
														<DocsHub.Card key={guide.slug} href={guideHref(guide)}>
															<DocsHub.CardEyebrow>
																{guide.frontmatter.section.title}
															</DocsHub.CardEyebrow>
															<DocsHub.CardTitle>{guide.frontmatter.title}</DocsHub.CardTitle>
															<DocsHub.CardDescription>
																{guide.frontmatter.description}
															</DocsHub.CardDescription>
														</DocsHub.Card>
													))}
												</DocsHub.List>
											</DocsHub.Block>
										) : null}
										<DocsHub.Block kind="sections">
											<DocsHub.BlockTitle>What's inside</DocsHub.BlockTitle>
											<DocsHub.List>
												{cards.map((card) => (
													<DocsHub.Card key={card.href} href={card.href}>
														<DocsHub.CardTitle>{card.title}</DocsHub.CardTitle>
														<DocsHub.CardDescription>{card.description}</DocsHub.CardDescription>
														{card.count ? (
															<DocsHub.CardCount>{card.count}</DocsHub.CardCount>
														) : null}
													</DocsHub.Card>
												))}
											</DocsHub.List>
										</DocsHub.Block>
									</DocsHub>

									{readme ? (
										<div mix={[mf("e-content")]}>
											<Typeset preset="docs">{readme.overview.content}</Typeset>
										</div>
									) : null}
								</div>
							</PackageHero.Hub>
						</article>
						{readme?.api ? (
							<ApiAnchorForward
								ids={readme.api.anchors.map((anchor) => anchor.id)}
								href={pkgHref.api(name)}
							/>
						) : null}
					</DocsLayout>
				</DocumentLayout>,
			);

			return response;
		},
		adsDayTag(),
	);
}

/**
 * The hub's cards: each section of the package's own guides entered at its first guide, each
 * catalogue kind at its list, the guides that use it, then its API.
 */
function hubCards(
	site: PackageSite,
	sections: Awaited<ReturnType<typeof listGuides>>,
	generated: number,
	using: number,
): HubCard[] {
	let { entry, name } = site;
	let cards: HubCard[] = [];

	if (generated > 0) {
		cards.push({
			title: KIND_TITLES.guides,
			href: pkgHref.list(name, "guides"),
			description: `The ideas every part of ${entry.name} shares, read before any one part.`,
			count: count(generated, "guide", "guides"),
		});
	}

	for (let section of sections) {
		let guides = sectionGuides(section);
		let first: GuideEntry | undefined = guides.at(0);
		if (!first) continue;
		cards.push({
			title: section.title,
			href: guideHref(first),
			description: first.frontmatter.description,
			count: count(guides.length, "guide", "guides"),
		});
	}

	for (let kind of catalogueKinds(site)) {
		cards.push({
			title: KIND_TITLES[kind],
			href: pkgHref.list(name, kind),
			description: KIND_CARD_DESCRIPTIONS[kind] ?? "",
		});
	}

	if (using > 0) {
		cards.push({
			title: `Guides that use ${entry.name}`,
			href: `${pkgHref.list(name, "guides")}#guides-that-use`,
			description: `Tasks that span the collection, each building with ${entry.name} beside other packages.`,
			count: count(using, "guide", "guides"),
		});
	}

	cards.push({
		title: "API",
		href: pkgHref.api(name),
		description: `Every export of ${entry.name}, by the entry point it is imported from.`,
	});

	return cards;
}

/**
 * The package's hand-written entry copy, rendered in the site's content vocabulary, or `null`
 * for a package without one or whose copy will not parse.
 */
async function renderEntryCopy(ctx: AppContext, name: string) {
	let source = await readEntryCopy(name);
	if (source === null) return null;

	let parsed = Markdown.parse(source, CONTENT_OPTIONS);
	if (isFailure(parsed)) {
		ctx.log.fail(parsed.error, { package: name, line: parsed.error.position?.start.line ?? null });
		return null;
	}

	let prepared = prepareArticle(parsed.data.document, CONTENT_OPTIONS);
	if (isFailure(prepared)) {
		ctx.log.fail(prepared.error, {
			package: name,
			line: prepared.error.position?.start.line ?? null,
		});
		return null;
	}

	return toRemix(prepared.data, { components: DOCS_COMPONENTS });
}
