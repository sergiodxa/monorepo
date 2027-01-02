/**
 * The three refund rules, one per plan.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { CourseRefunds } from "~/resources/views/demos/centered/refunds";
import { CENTERED_THEME } from "~/resources/views/demos/centered/theme";

export default {
	usual: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...CENTERED_THEME}>
				<CourseRefunds />
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
