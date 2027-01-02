/**
 * The enrol band that ends the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { CourseClosing } from "~/resources/views/demos/centered/closing";
import { CENTERED_THEME } from "~/resources/views/demos/centered/theme";

export default {
	usual: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...CENTERED_THEME}>
				<CourseClosing />
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
