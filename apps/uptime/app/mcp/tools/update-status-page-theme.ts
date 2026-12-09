/**
 * Answers `update_status_page_theme`: compiles the theme through the same check the edit
 * screen's save runs and stores it with its source. A refused theme leaves the stored one
 * untouched and reports every problem with the template, line and column to fix.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createTool, ToolError } from "@sdxc/mcp/server";
import { isFailure, unwrap } from "@sdxc/result";

import { FALLBACK_LANGUAGE, translate } from "~/app/initializers/i18n";
import { forAbility } from "~/app/mcp/ability";
import toolset from "~/app/mcp/tools";
import abilities from "~/app/policies/abilities";
import { compileTheme } from "~/app/services/status-page-theme";
import { themeComponents } from "~/resources/views/status-pages/theme-components";

/**
 * Replaces a status page's whole theme. A refusal is a tool error whose text is JSON with
 * `saved: false` and `problems`, so a model reads each location without parsing prose.
 */
export default createTool(toolset.updateStatusPageTheme, {
	...forAbility(abilities.statusPages.write),
	handler: async (ctx) => {
		let { statusPageId, layout, partials, enabled } = ctx.input;
		let page = await ctx.models.statusPages.inTeam(ctx.apiTeam.id).find(statusPageId);
		if (!page) throw new ToolError("Status page not found");

		let { t } = translate(FALLBACK_LANGUAGE);
		let source = { layout, partials };
		let templates = compileTheme(source, themeComponents(t), t);
		if (isFailure(templates)) {
			throw new ToolError(
				JSON.stringify({
					saved: false,
					message: t("page.editStatusPage.theme.issues.summary"),
					problems: templates.error.problems,
				}),
			);
		}

		let themeEnabled = enabled ?? Boolean(page.theme_enabled);
		unwrap(
			await ctx.models.statusPages.saveTheme(page.id, {
				source,
				templates: templates.data,
				enabled: themeEnabled,
			}),
		);
		return { theme: { saved: true, enabled: themeEnabled, layout, partials } };
	},
});
