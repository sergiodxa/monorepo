/**
 * The list of one kind of a package's content under its trail and title: its guides as prose
 * lists, its utilities as an index, everything else as tiles.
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

import type { NavEntry, NavGroup } from "~/app/services/navigation";

import { pkgHref } from "~/app/services/package-sites";
import CatalogueIndex from "~/resources/components/catalogue-index";
import { EntrySummary, EntryTitle } from "~/resources/components/entry";
import PageActions from "~/resources/components/page-actions";
import UiCatalogue from "~/resources/components/ui-catalogue";

/** One linked guide in a list. */
export interface GuideLink {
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

/** A package's guides, its own by section and the ones across the collection that use it. */
export interface GuideListContent {
	packageName: string;
	sections: Array<{ title: string; guides: GuideLink[] }>;
	/** The cross-package guides that use the package, linked at their `/docs` address. */
	using: GuideLink[];
}

/**
 * The guides list: each section of the package's own guides, then the cross-package guides
 * that use it. A package with neither points the reader at its API page.
 */
function GuideLists(handle: Handle<GuideListContent>) {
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

/** What a kind's list draws under its header, read before the page renders. */
export type ListContent =
	| { kind: "guides"; guides: GuideListContent }
	| { kind: "groups"; groups: NavGroup[] }
	| { kind: "catalogue"; components: NavEntry[]; exports: NavGroup[] };

/** Draws a kind's list: the guides as prose lists, the utilities as an index, the rest as tiles. */
function ListBody(handle: Handle<{ content: ListContent }>) {
	return () => {
		let { content } = handle.props;
		if (content.kind === "guides") return <GuideLists {...content.guides} />;
		if (content.kind === "groups") return <CatalogueIndex groups={content.groups} />;
		return <UiCatalogue components={content.components} exports={content.exports} />;
	};
}

namespace PackageListView {
	export interface Props {
		/** The published name, `@sdxc/<directory>`. */
		name: string;
		packageHref: string;
		title: string;
		description: string;
		href: string;
		markdownHref: string;
		markdownUrl: string;
		sourceUrl: string;
		content: ListContent;
	}
}

/** The header every kind's list shares, then the list itself. */
export default function PackageListView(handle: Handle<PackageListView.Props>) {
	return () => {
		let {
			content,
			description,
			href,
			markdownHref,
			markdownUrl,
			name,
			packageHref,
			sourceUrl,
			title,
		} = handle.props;

		return (
			<article mix={[mf("h-entry"), vstack({ gap: 10, align: "stretch" })]}>
				<DocsPageHeader>
					<DocsPageHeader.Crumbs>
						<DocsPageHeader.Crumb href={pkgHref.index()}>Packages</DocsPageHeader.Crumb>
						<DocsPageHeader.Crumb href={packageHref}>{name}</DocsPageHeader.Crumb>
						<DocsPageHeader.Crumb current>{title}</DocsPageHeader.Crumb>
					</DocsPageHeader.Crumbs>
					<DocsPageHeader.Title>
						<EntryTitle href={href}>{title}</EntryTitle>
					</DocsPageHeader.Title>
					<DocsPageHeader.Description>
						<EntrySummary>{description}</EntrySummary>
					</DocsPageHeader.Description>
					<DocsPageHeader.Meta>
						<PageActions
							markdownHref={markdownHref}
							markdownUrl={markdownUrl}
							sourceUrl={sourceUrl}
						/>
					</DocsPageHeader.Meta>
				</DocsPageHeader>
				<div mix={[mf("e-content"), m(0)]}>
					<ListBody content={content} />
				</div>
			</article>
		);
	};
}
