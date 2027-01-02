/**
 * The questions band, closed and with an answer open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { HeadingScope } from "@sdxc/ui";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { Questions } from "~/resources/views/demos/hollyhock/questions";
import { HOLLYHOCK_THEME } from "~/resources/views/demos/hollyhock/theme";

export default {
	closed: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...HOLLYHOCK_THEME}>
				<HeadingScope>
					<Questions />
				</HeadingScope>
			</DemoTheme>
		</StoryPage>
	),
	answerOpen: () => (
		<StoryPage siteFooter={false} press="summary">
			<DemoTheme {...HOLLYHOCK_THEME}>
				<HeadingScope>
					<Questions />
				</HeadingScope>
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
