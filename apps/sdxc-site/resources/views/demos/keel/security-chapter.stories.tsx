/**
 * The six controls of the security chapter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { SecurityChapter } from "~/resources/views/demos/keel/security-chapter";
import { KEEL_THEME } from "~/resources/views/demos/keel/theme";

export default {
	usual: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...KEEL_THEME}>
				<SecurityChapter />
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
