/**
 * The questions band, closed and with an answer open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { CourseFaq } from "~/resources/views/demos/centered/faq";
import { CENTERED_THEME } from "~/resources/views/demos/centered/theme";

export default {
	closed: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...CENTERED_THEME}>
				<CourseFaq />
			</DemoTheme>
		</StoryPage>
	),
	answerOpen: () => (
		<StoryPage siteFooter={false} press="summary">
			<DemoTheme {...CENTERED_THEME}>
				<CourseFaq />
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
