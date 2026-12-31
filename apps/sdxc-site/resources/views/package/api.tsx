/**
 * A package's API reference: its trail and title, how to take the page elsewhere, then the API
 * section of its README.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { mf } from "@sdxc/microformats/ui";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { Typeset } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";

import { pkgHref } from "~/app/services/package-sites";
import { EntrySummary, EntryTitle } from "~/resources/components/entry";
import PageActions from "~/resources/components/page-actions";

namespace PackageApiView {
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
		/** The README's API section, already rendered. */
		children: RemixNode;
	}
}

/** The reference under its header. */
export default function PackageApiView(handle: Handle<PackageApiView.Props>) {
	return () => {
		let {
			children,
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
			<article mix={[mf("h-entry"), vstack({ gap: 4, align: "stretch" })]}>
				<DocsPageHeader>
					<DocsPageHeader.Crumbs>
						<DocsPageHeader.Crumb href={pkgHref.index()}>Packages</DocsPageHeader.Crumb>
						<DocsPageHeader.Crumb href={packageHref}>{name}</DocsPageHeader.Crumb>
						<DocsPageHeader.Crumb current>API</DocsPageHeader.Crumb>
					</DocsPageHeader.Crumbs>
					<DocsPageHeader.Title mono>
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

				<div mix={[mf("e-content")]}>
					<Typeset preset="docs" mix={[m("2.5rem", 0, 0, 0)]}>
						{children}
					</Typeset>
				</div>
			</article>
		);
	};
}
