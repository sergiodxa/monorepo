/**
 * The page for an address the docs do not have, with the search filled from it and places to start
 * again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { HeadingScope } from "../components/heading-scope.js";
import { SearchField } from "../components/search-field.js";

import { DocsNotFound, searchQueryFromPath } from "./docs-not-found.js";

/** The address that matched nothing. */
const MISSING_PATH = "/docs/guides/web-hooks";

/** The pages most readers start from. */
const LINKS = [
	{ title: "Quickstart", href: "/docs/quickstart", description: "Add your first monitor." },
	{ title: "API overview", href: "/docs/api/overview", description: "Create monitors from code." },
];

export default {
	searchAndLinks: () => (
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
	),
} satisfies Stories;
