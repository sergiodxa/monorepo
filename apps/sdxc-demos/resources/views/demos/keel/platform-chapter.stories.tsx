/**
 * The platform chapter and its five product scenes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { PlatformChapter } from "~/resources/views/demos/keel/platform-chapter";
import { KEEL_THEME } from "~/resources/views/demos/keel/theme";

export default {
	usual: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...KEEL_THEME}>
				<PlatformChapter />
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
