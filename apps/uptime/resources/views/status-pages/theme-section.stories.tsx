/**
 * The row that says whether visitors see a status page's theme or the built-in design. A narrow
 * screen leaves the row out, since the editor it opens asks for a wider one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import { statusPage } from "~/app/test/story-records";
import { DEFAULT_THEME_SOURCE } from "~/resources/views/status-pages/default-theme";
import ThemeSection from "~/resources/views/status-pages/theme-section";

export default {
	off: () => <ThemeSection page={statusPage()} team={STORY_TEAM} intl={STORY_INTL} />,
	on: () => (
		<ThemeSection
			page={statusPage({ theme_source: DEFAULT_THEME_SOURCE, theme_enabled: true })}
			team={STORY_TEAM}
			intl={STORY_INTL}
		/>
	),
} satisfies Stories;
