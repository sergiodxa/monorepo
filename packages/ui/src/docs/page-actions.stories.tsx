/**
 * The button that copies a page as Markdown and the menu of other ways to use it, closed and open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { hstack } from "@sdxc/u/layout";

import { PageActions } from "./page-actions.js";

/** The page's Markdown, as an address the copy button can read. */
const MARKDOWN = "data:text/markdown,%23%20Install%20the%20CLI";

/** The menu's destinations: the name and the line on what each does with the page. */
const LINKS = [
	{
		title: "View as Markdown",
		description: "Read this page as plain text",
		href: "/docs/install.md",
	},
	{
		title: "Open in Claude",
		description: "Ask questions about this page",
		href: "https://claude.ai/new",
	},
	{
		title: "Open in ChatGPT",
		description: "Ask questions about this page",
		href: "https://chatgpt.com",
	},
	{
		title: "Edit on GitHub",
		description: "Suggest a change to this page",
		href: "https://github.com/acme/docs",
	},
];

/**
 * Every action a docs page offers, at the end of the line so the menu has room to open toward its
 * start; `open` presses the chevron as the story loads.
 */
function InstallPageActions(handle: Handle<{ open?: boolean }>) {
	return () => (
		<div mix={hstack({ justify: "end" })}>
			<PageActions>
				<PageActions.Copy href={MARKDOWN} copied="Copied" failed="Could not copy the page">
					Copy page
				</PageActions.Copy>
				<PageActions.More
					aria-label="More ways to use this page"
					data-story-press={handle.props.open ? "" : undefined}
				/>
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
		</div>
	);
}

export default {
	closed: () => <InstallPageActions />,
	open: () => <InstallPageActions open />,
} satisfies Stories;
