/**
 * The four figures about Keel's traffic.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { FiguresStrip } from "~/resources/views/demos/keel/figures-strip";
import { KEEL_THEME } from "~/resources/views/demos/keel/theme";

export default {
	usual: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...KEEL_THEME}>
				<FiguresStrip />
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
