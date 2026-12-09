/**
 * Answers `get_status_page_theme_reference`: the variables, elements, limits, filters and
 * stripped markup a status page theme works with, from the same reference the edit screen
 * and the docs list, so an agent writes against exactly what a save accepts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createTool } from "@sdxc/mcp/server";

import { FALLBACK_LANGUAGE, translate } from "~/app/initializers/i18n";
import { forAbility } from "~/app/mcp/ability";
import toolset from "~/app/mcp/tools";
import abilities from "~/app/policies/abilities";
import { themeReference } from "~/app/services/status-page-theme-reference";

/** The theme reference with its descriptions in English, for any key that reads status pages. */
export default createTool(toolset.getStatusPageThemeReference, {
	...forAbility(abilities.statusPages.read),
	handler: () => themeReference(translate(FALLBACK_LANGUAGE).t),
});
