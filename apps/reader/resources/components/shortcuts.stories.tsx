/**
 * Stories of the sheet that lists every key, opened from the button in the top bar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { shortcutsCopy } from "~/app/http/controllers/chrome-copy";
import { STORY_INTL, STORY_INTL_ES, StoryPress } from "~/app/test/stories";
import Shortcuts from "~/resources/components/shortcuts";

export default {
	button: () => (
		<Shortcuts copy={shortcutsCopy(STORY_INTL)} searchFieldId="search" sidebarId="sidebar" />
	),
	sheet: () => (
		<StoryPress selector="button">
			<Shortcuts copy={shortcutsCopy(STORY_INTL)} searchFieldId="search" sidebarId="sidebar" />
		</StoryPress>
	),
	inSpanish: () => (
		<StoryPress selector="button">
			<Shortcuts copy={shortcutsCopy(STORY_INTL_ES)} searchFieldId="search" sidebarId="sidebar" />
		</StoryPress>
	),
} satisfies Stories;
