/**
 * Answers `get_status_page_theme`: a status page's theme source and whether the public page
 * renders through it. A page that never saved a theme answers with the default theme,
 * flagged unsaved, so an agent edits the built-in design rather than a blank page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createTool, ToolError } from "@sdxc/mcp/server";

import { forAbility } from "~/app/mcp/ability";
import toolset from "~/app/mcp/tools";
import abilities from "~/app/policies/abilities";
import { DEFAULT_THEME_SOURCE } from "~/resources/views/status-pages/default-theme";

/** Reads one status page's theme as its author edits it. */
export default createTool(toolset.getStatusPageTheme, {
	...forAbility(abilities.statusPages.read),
	handler: async (ctx) => {
		let page = await ctx.models.statusPages.inTeam(ctx.apiTeam.id).find(ctx.input.statusPageId);
		if (!page) throw new ToolError("Status page not found");
		let source = page.theme_source ?? DEFAULT_THEME_SOURCE;
		return {
			theme: {
				saved: page.theme_source !== null,
				enabled: Boolean(page.theme_enabled),
				layout: source.layout,
				partials: source.partials,
			},
		};
	},
});
