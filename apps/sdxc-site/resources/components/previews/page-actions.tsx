/**
 * Live preview for `PageActions`: the "Copy page" split button with the menu a docs page
 * offers, from its Markdown twin to the assistants a reader hands the page to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { PageActions } from "@sdxc/ui/docs";

/** The source the page shows, matching the markup below. */
const CODE = `<PageActions>
	<PageActions.Copy href="/docs/install.md" copied="Copied" failed="Could not copy the page">
		Copy page
	</PageActions.Copy>
	<PageActions.More aria-label="More ways to use this page" />
	<PageActions.Menu aria-label="More ways to use this page">
		<PageActions.Link href="/docs/install.md">
			<PageActions.LinkText>
				<PageActions.LinkTitle>View as Markdown</PageActions.LinkTitle>
				<PageActions.LinkDescription>Read this page as plain text</PageActions.LinkDescription>
			</PageActions.LinkText>
		</PageActions.Link>
		<PageActions.Link href={claudeUrl} target="_blank" rel="noopener noreferrer">
			<PageActions.LinkText>
				<PageActions.LinkTitle>Open in Claude</PageActions.LinkTitle>
				<PageActions.LinkDescription>Ask questions about this page</PageActions.LinkDescription>
			</PageActions.LinkText>
		</PageActions.Link>
	</PageActions.Menu>
</PageActions>`;

/** The menu's destinations: the name and the line on what each does with the page. */
const LINKS = [
	{ title: "View as Markdown", description: "Read this page as plain text", href: "#install.md" },
	{ title: "Open in Claude", description: "Ask questions about this page", href: "#claude" },
	{ title: "Open in ChatGPT", description: "Ask questions about this page", href: "#chatgpt" },
	{ title: "Edit on GitHub", description: "Suggest a change to this page", href: "#github" },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<PageActions>
			<PageActions.Copy href="#install.md" copied="Copied" failed="Could not copy the page">
				Copy page
			</PageActions.Copy>
			<PageActions.More aria-label="More ways to use this page" />
			<PageActions.Menu aria-label="More ways to use this page">
				{LINKS.map((link) => (
					<PageActions.Link key={link.href} href={link.href}>
						<PageActions.LinkText>
							<PageActions.LinkTitle>{link.title}</PageActions.LinkTitle>
							<PageActions.LinkDescription>{link.description}</PageActions.LinkDescription>
						</PageActions.LinkText>
					</PageActions.Link>
				))}
			</PageActions.Menu>
		</PageActions>
	),
};
