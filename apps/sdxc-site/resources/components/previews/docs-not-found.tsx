/**
 * Live preview for `DocsNotFound`: the 404 a reader sees after following an old link to
 * `/docs/guides/web-hooks`, with the search already holding "web hooks" and the two pages
 * most readers start from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is } from "@sdxc/u/size";
import { HeadingScope, SearchField } from "@sdxc/ui";
import { DocsNotFound, searchQueryFromPath } from "@sdxc/ui/docs";

/** The address the preview pretends matched nothing. */
const MISSING_PATH = "/docs/guides/web-hooks";

/** The source the page shows, matching the markup below. */
const CODE = `<DocsNotFound>
	<DocsNotFound.Header>
		<DocsNotFound.Eyebrow>404</DocsNotFound.Eyebrow>
		<DocsNotFound.Title>Page not found</DocsNotFound.Title>
		<DocsNotFound.Body>No page answers to this address. It may have moved, so search for it.</DocsNotFound.Body>
		<DocsNotFound.Path>{url.pathname}</DocsNotFound.Path>
	</DocsNotFound.Header>
	<DocsNotFound.Search>
		<SearchField aria-label="Search the docs">
			<SearchField.Input name="q" defaultValue={searchQueryFromPath(url.pathname)} />
		</SearchField>
	</DocsNotFound.Search>
	<DocsNotFound.Links>
		<DocsNotFound.LinksTitle>Or start from one of these</DocsNotFound.LinksTitle>
		<DocsNotFound.List>
			<DocsNotFound.Link href="/docs/quickstart">
				<DocsNotFound.LinkTitle>Quickstart</DocsNotFound.LinkTitle>
				<DocsNotFound.LinkDescription>Add your first monitor.</DocsNotFound.LinkDescription>
			</DocsNotFound.Link>
		</DocsNotFound.List>
	</DocsNotFound.Links>
</DocsNotFound>`;

/** The pages most readers start from. */
const LINKS = [
	{
		title: "Quickstart",
		href: "/examples/docs/quickstart",
		description: "Add your first monitor.",
	},
	{
		title: "API overview",
		href: "/examples/docs/api/overview",
		description: "Create monitors from code.",
	},
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[is("full")]}>
			<HeadingScope>
				<DocsNotFound>
					<DocsNotFound.Header>
						<DocsNotFound.Eyebrow>404</DocsNotFound.Eyebrow>
						<DocsNotFound.Title>Page not found</DocsNotFound.Title>
						<DocsNotFound.Body>
							No page answers to this address. It may have moved, so search for it.
						</DocsNotFound.Body>
						<DocsNotFound.Path>{MISSING_PATH}</DocsNotFound.Path>
					</DocsNotFound.Header>
					<DocsNotFound.Search>
						<SearchField aria-label="Search the docs">
							<SearchField.Input name="q" defaultValue={searchQueryFromPath(MISSING_PATH)} />
						</SearchField>
					</DocsNotFound.Search>
					<DocsNotFound.Links>
						<DocsNotFound.LinksTitle>Or start from one of these</DocsNotFound.LinksTitle>
						<DocsNotFound.List>
							{LINKS.map((link) => (
								<DocsNotFound.Link key={link.href} href={link.href}>
									<DocsNotFound.LinkTitle>{link.title}</DocsNotFound.LinkTitle>
									<DocsNotFound.LinkDescription>{link.description}</DocsNotFound.LinkDescription>
								</DocsNotFound.Link>
							))}
						</DocsNotFound.List>
					</DocsNotFound.Links>
				</DocsNotFound>
			</HeadingScope>
		</div>
	),
};
