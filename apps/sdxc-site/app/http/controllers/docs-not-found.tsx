/**
 * The 404 a documentation route answers with. It keeps the shell, because a reader
 * who mistyped a slug is one click from the tree they wanted, searches for the words in
 * the address, and asks search engines to leave it out, since the address names no page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { Button, SearchField } from "@sdxc/ui";
import { DocsNotFound, searchQueryFromPath } from "@sdxc/ui/docs";

import type { AppContext } from "~/app/initializers/router";
import type { NavTree } from "~/app/services/navigation";

import { NOINDEX } from "~/app/initializers/seo";
import { listStartGuides } from "~/app/services/docs";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

/** A page the 404 offers to start from, with the line on what it gets the reader. */
interface StartLink {
	title: string;
	href: string;
	description?: string;
}

/** How many of the newcomer's guides the 404 offers after the way back. */
const START_LINKS = 3;

/**
 * Renders the documentation 404 with a `404` status: the missing address, a search form
 * that `GET`s `/search` pre-filled from the address's last segment, the way back to the
 * tree the address was under, then the first guides a newcomer reads.
 *
 * @param ctx - The request being answered.
 * @param tree - The tree of the part of the site the address was under, so the shell around the message still navigates and the way back leads to where the reader was.
 * @returns The rendered 404 document.
 */
export default async function docsNotFound(ctx: AppContext, tree: NavTree) {
	let path = ctx.url.pathname;
	let guides = (await listStartGuides()).slice(0, START_LINKS);
	let links: StartLink[] = [
		{ title: `Back to ${tree.label}`, href: tree.href },
		...guides
			.map((guide) => ({
				title: guide.frontmatter.title,
				href: routes.docs.show.href({ slug: guide.slug }),
				description: guide.frontmatter.description,
			}))
			.filter((link) => link.href !== tree.href),
	];

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title="Not found — sdxc"
			description="No documentation page answers to that address."
			robots={NOINDEX}
			siteFooter={false}
		>
			<DocsLayout tree={tree} filterQuery={ctx.url.searchParams.get("filter")} activePath="">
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
			</DocsLayout>
		</DocumentLayout>,
		{ status: 404 },
	);
}
