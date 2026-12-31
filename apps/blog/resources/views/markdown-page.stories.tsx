/**
 * A page written in Markdown, holding every block its source may use, and one with a long title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { markdownPage, renderPage } from "~/app/test/stories";
import { MarkdownPageView } from "~/resources/views/markdown-page";
import routes from "~/routes/web";

/** The MCP page, the one page this view serves. */
const MCP = {
	title: "MCP server",
	description: "Connect this blog to your agent so it can search and read my writing.",
	activePath: routes.mcp.index.href(),
	markdownHref: routes.mcpMarkdown.href(),
	locale: "en",
};

export default {
	everyBlock: () => renderPage(MarkdownPageView, { ...MCP, document: markdownPage().document }),
	longTitle: () =>
		renderPage(MarkdownPageView, {
			...MCP,
			title: "Connect your agent to everything I have published with the Model Context Protocol",
			document: markdownPage().document,
		}),
} satisfies Stories;
