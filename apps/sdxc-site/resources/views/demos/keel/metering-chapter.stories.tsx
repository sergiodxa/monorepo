/**
 * The metering chapter, on its first language and on another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { MeteringChapter } from "~/resources/views/demos/keel/metering-chapter";
import { KEEL_THEME } from "~/resources/views/demos/keel/theme";

export default {
	typescript: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...KEEL_THEME}>
				<MeteringChapter />
			</DemoTheme>
		</StoryPage>
	),
	python: () => (
		<StoryPage siteFooter={false} press='input[value="python"]'>
			<DemoTheme {...KEEL_THEME}>
				<MeteringChapter />
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
