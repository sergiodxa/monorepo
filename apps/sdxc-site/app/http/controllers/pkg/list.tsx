/**
 * `GET /pkg/:name/:kind` — the list of one kind of a package's content: its guides, then the
 * cross-package guides that use it; the utilities by family; the components; one `@sdxc/ui`
 * subpath's exports; or the icon gallery. Which kinds a package has is its `PackageSite`'s.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { mf } from "@sdxc/microformats/ui";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { Typeset } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { GuideEntry } from "~/app/services/docs";
import type { NavEntry, NavGroup, NavTree } from "~/app/services/navigation";
import type { PackageKind, PackageSite } from "~/app/services/package-sites";

import { withBundleCache } from "~/app/http/caching";
import notFound from "~/app/http/controllers/docs-not-found";
import { represent, representNotFound } from "~/app/http/representation";
import { pageSchema, seo, trailSchema } from "~/app/initializers/seo";
import { adsDayTag } from "~/app/services/ads";
import { guideHref, listGuides, listGuidesUsing, sectionGuides } from "~/app/services/docs";
import { listGeneratedGuides } from "~/app/services/generated-guides";
import {
	buildPackagesNav,
	buildPackageSiteNav,
	listComponentEntries,
	listUiExportGroups,
	listUtilityGroups,
} from "~/app/services/navigation";
import { listMarkdown } from "~/app/services/package-site-markdown";
import {
	findPackageSite,
	KIND_TITLES,
	pkgHref,
	pkgMarkdownHref,
	siteKind,
} from "~/app/services/package-sites";
import { isUiSubpath } from "~/app/services/ui-subpaths";
import { absoluteUrl } from "~/config/constants";
import CatalogueIndex from "~/resources/components/catalogue-index";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import { EntrySummary, EntryTitle } from "~/resources/components/entry";
import PageActions from "~/resources/components/page-actions";
import UiCatalogue from "~/resources/components/ui-catalogue";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

/** Where a package's source is read, which every list's `Open` menu points at. */
const SOURCE_BASE = "https://github.com/sergiodxa/monorepo/tree/main/packages/";

/**
 * Renders the list, or its Markdown for a request that prefers it. A name no package answers
 * to, or a kind its site does not list, is the not-found page.
 */
export default createAction(routes.pkg.list, async (ctx) => {
	let params = s.parse(
		s.object({ name: s.string(), kind: s.string(), format: s.optional(s.string()) }),
		ctx.params,
	);
	let site = findPackageSite(params.name);
	let kind = site === null ? null : siteKind(site, params.kind);
	if (site === null || kind === null) {
		return await representNotFound(ctx.request, params.format, async () =>
			notFound(ctx, site === null ? await buildPackagesNav() : await buildPackageSiteNav(site)),
		);
	}

	return await represent(ctx.request, params.format, {
		html: () => renderList(ctx, site, kind),
		markdown: () => listMarkdown(site, kind, ctx.url.searchParams),
	});
});

/** What each kind's list says it holds, under its title. */
const KIND_DESCRIPTIONS: Record<PackageKind, (name: string) => string> = {
	guides: (name) => `Every guide about ${name}, then the guides that use it beside other packages.`,
	utilities: (name) => `Every utility ${name} exports, under the subpath it is imported from.`,
	components: (name) => `Every component ${name} ships, under the namespace it is imported from.`,
	mixins: (name) => `Every mixin ${name} exports from its mixins subpath.`,
	behaviors: (name) => `Every behavior class ${name} exports from its behaviors subpath.`,
	animations: (name) => `Every animation ${name} exports from its animations subpath.`,
	styles: (name) => `Every style recipe ${name} exports from its styles subpath.`,
	gallery: (name) => `Every icon ${name} renders.`,
};

/** The list page of one kind, the gallery drawing its own. */
async function renderList(ctx: AppContext, site: PackageSite, kind: PackageKind) {
	if (kind === "gallery") {
		let { default: galleryPage } = await import("~/app/http/controllers/icons-gallery");
		return await galleryPage(ctx, site);
	}

	let tree = await buildPackageSiteNav(site);
	return await listPage(ctx, site, kind, tree, await listContent(site, kind));
}

/** What a kind's list draws under its header, read before the page renders. */
type ListContent =
	| { kind: "guides"; guides: GuideLists.Props }
	| { kind: "groups"; groups: NavGroup[] }
	| { kind: "catalogue"; components: NavEntry[]; exports: NavGroup[] };

/** Reads the entries one kind's list draws. */
async function listContent(site: PackageSite, kind: PackageKind): Promise<ListContent> {
	if (kind === "guides") return { kind: "guides", guides: await guideLists(site) };
	if (kind === "utilities") return { kind: "groups", groups: await listUtilityGroups() };
	if (kind === "components") {
		return { kind: "catalogue", components: await listComponentEntries(), exports: [] };
	}
	let exports = isUiSubpath(kind) ? await listUiExportGroups([kind]) : [];
	return { kind: "catalogue", components: [], exports };
}

/** Draws a kind's list: the guides as prose lists, the utilities as an index, the rest as tiles. */
function ListBody(handle: Handle<{ content: ListContent }>) {
	return () => {
		let { content } = handle.props;
		if (content.kind === "guides") return <GuideLists {...content.guides} />;
		if (content.kind === "groups") return <CatalogueIndex groups={content.groups} />;
		return <UiCatalogue components={content.components} exports={content.exports} />;
	};
}

/** A package's guides: the generated ones and its own by section, then the guides using it. */
async function guideLists(site: PackageSite): Promise<GuideLists.Props> {
	let generated = listGeneratedGuides(site.name).map((guide) => ({
		title: guide.title,
		href: pkgHref.item(site.name, "guides", guide.slug),
		description: guide.summary,
	}));
	let own = (await listGuides(site.name)).map((section) => ({
		title: section.title,
		guides: sectionGuides(section).map(guideLink),
	}));

	return {
		packageName: site.entry.name,
		sections:
			generated.length > 0 ? [{ title: KIND_TITLES.guides, guides: generated }, ...own] : own,
		using: (await listGuidesUsing(site.name)).map(guideLink),
	};
}

/** A guide as a list links it: its title, its address and its one-sentence description. */
function guideLink(guide: GuideEntry): GuideLink {
	return {
		title: guide.frontmatter.title,
		href: guideHref(guide),
		description: guide.frontmatter.description,
	};
}

/** One linked guide in a list. */
interface GuideLink {
	title: string;
	href: string;
	description: string;
}

/** A run of linked guides, each followed by the sentence that says what it covers. */
function GuideList(handle: Handle<{ guides: GuideLink[] }>) {
	return () => (
		<ul>
			{handle.props.guides.map((guide) => (
				<li key={guide.href}>
					<a href={guide.href}>{guide.title}</a> — {guide.description}
				</li>
			))}
		</ul>
	);
}

namespace GuideLists {
	export interface Props {
		packageName: string;
		sections: Array<{ title: string; guides: GuideLink[] }>;
		/** The cross-package guides that use the package, linked at their `/docs` address. */
		using: GuideLink[];
	}
}

/**
 * The guides list: each section of the package's own guides, then the cross-package guides
 * that use it. A package with neither points the reader at its API page.
 */
function GuideLists(handle: Handle<GuideLists.Props>) {
	return () => {
		let { packageName, sections, using } = handle.props;

		return (
			<Typeset preset="docs">
				{sections.map((section) => (
					<section key={section.title}>
						<h2>{section.title}</h2>
						<GuideList guides={section.guides} />
					</section>
				))}
				{using.length > 0 ? (
					<section>
						<h2 id="guides-that-use">Guides that use {packageName}</h2>
						<GuideList guides={using} />
					</section>
				) : null}
				{sections.length === 0 && using.length === 0 ? (
					<p>No guide covers {packageName} yet; its API page documents every export.</p>
				) : null}
			</Typeset>
		);
	};
}

/**
 * The page every kind's list is drawn in: the package site's sidebar, a trail back to the
 * package, the kind as the title, and the list below.
 */
async function listPage(
	ctx: AppContext,
	site: PackageSite,
	kind: PackageKind,
	tree: NavTree,
	content: ListContent,
) {
	let title = KIND_TITLES[kind];
	let description = KIND_DESCRIPTIONS[kind](site.entry.name);
	let activePath = pkgHref.list(site.name, kind);
	let markdownHref = pkgMarkdownHref.list(site.name, kind);
	let canonical = seo.canonical(ctx.url);

	return await withBundleCache(
		ctx.request,
		async () => {
			let response = ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={`${title} — ${site.entry.name}`}
					description={description}
					canonical={ctx.url.href}
					schema={[
						pageSchema({
							name: `${title} — ${site.entry.name}`,
							description,
							url: canonical,
							cardTitle: `${title} — ${site.entry.name}`,
						}),
						trailSchema(
							[
								{ name: "Packages", url: pkgHref.index() },
								{ name: site.entry.name, url: pkgHref.site(site.name) },
							],
							{ name: title, url: canonical },
						),
					]}
					siteFooter={false}
				>
					<DocsLayout
						tree={tree}
						filterQuery={ctx.url.searchParams.get("filter")}
						activePath={activePath}
						feedback={{ sent: isFeedbackSent(ctx.url) }}
					>
						<article mix={[mf("h-entry"), vstack({ gap: 10, align: "stretch" })]}>
							<DocsPageHeader>
								<DocsPageHeader.Crumbs>
									<DocsPageHeader.Crumb href={pkgHref.index()}>Packages</DocsPageHeader.Crumb>
									<DocsPageHeader.Crumb href={pkgHref.site(site.name)}>
										{site.entry.name}
									</DocsPageHeader.Crumb>
									<DocsPageHeader.Crumb current>{title}</DocsPageHeader.Crumb>
								</DocsPageHeader.Crumbs>
								<DocsPageHeader.Title>
									<EntryTitle href={activePath}>{title}</EntryTitle>
								</DocsPageHeader.Title>
								<DocsPageHeader.Description>
									<EntrySummary>{description}</EntrySummary>
								</DocsPageHeader.Description>
								<DocsPageHeader.Meta>
									<PageActions
										markdownHref={markdownHref}
										markdownUrl={absoluteUrl(markdownHref)}
										sourceUrl={`${SOURCE_BASE}${site.name}`}
									/>
								</DocsPageHeader.Meta>
							</DocsPageHeader>
							<div mix={[mf("e-content"), m(0)]}>
								<ListBody content={content} />
							</div>
						</article>
					</DocsLayout>
				</DocumentLayout>,
			);

			return response;
		},
		adsDayTag(),
	);
}
