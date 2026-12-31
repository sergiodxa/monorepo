/**
 * What a documentation address that names no page shows inside the docs shell: the address, a
 * search for what it names, and pages to start from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { Button, SearchField } from "@sdxc/ui";
import { DocsNotFound, searchQueryFromPath } from "@sdxc/ui/docs";

import routes from "~/routes/web";

/** A page the 404 offers to start from, with the line on what it gets the reader. */
export interface StartLink {
	title: string;
	href: string;
	description?: string;
}

namespace DocsNotFoundView {
	export interface Props {
		/** The address that was asked for. */
		path: string;
		links: StartLink[];
	}
}

/** The message, a search filled in from the address, and the links to start from. */
export default function DocsNotFoundView(handle: Handle<DocsNotFoundView.Props>) {
	return () => {
		let { links, path } = handle.props;

		return (
			<DocsNotFound>
				<DocsNotFound.Header>
					<DocsNotFound.Eyebrow>404</DocsNotFound.Eyebrow>
					<DocsNotFound.Title>Page not found</DocsNotFound.Title>
					<DocsNotFound.Body>
						No documentation page answers to this address. Search for what it names, or start from
						one of these.
					</DocsNotFound.Body>
					<DocsNotFound.Path>{path}</DocsNotFound.Path>
				</DocsNotFound.Header>
				<DocsNotFound.Search>
					<SearchField aria-label="Search the documentation">
						<form
							method="get"
							action={routes.search.href()}
							mix={[hstack({ gap: 2, align: "center" })]}
						>
							<div mix={[raw({ flex: "1 1 auto", minInlineSize: "0" })]}>
								<SearchField.Input
									name="q"
									aria-label="Search the documentation"
									defaultValue={searchQueryFromPath(path)}
								/>
							</div>
							<Button type="submit" variant="outline" color="neutral">
								Search
							</Button>
						</form>
					</SearchField>
				</DocsNotFound.Search>
				<DocsNotFound.Links>
					<DocsNotFound.LinksTitle>Start from one of these</DocsNotFound.LinksTitle>
					<DocsNotFound.List>
						{links.map((link) => (
							<DocsNotFound.Link key={link.href} href={link.href}>
								<DocsNotFound.LinkTitle>{link.title}</DocsNotFound.LinkTitle>
								{link.description ? (
									<DocsNotFound.LinkDescription>{link.description}</DocsNotFound.LinkDescription>
								) : null}
							</DocsNotFound.Link>
						))}
					</DocsNotFound.List>
				</DocsNotFound.Links>
			</DocsNotFound>
		);
	};
}
