/**
 * The tour on its first screen and on a later one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { HeadingScope } from "@sdxc/ui";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { ROOFTREE_THEME } from "~/resources/views/demos/rooftree/theme";
import { Tour } from "~/resources/views/demos/rooftree/tour";

export default {
	firstScreen: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...ROOFTREE_THEME}>
				<HeadingScope>
					<Tour />
				</HeadingScope>
			</DemoTheme>
		</StoryPage>
	),
	laterScreen: () => (
		<StoryPage siteFooter={false} press='input[value="calendar"]'>
			<DemoTheme {...ROOFTREE_THEME}>
				<HeadingScope>
					<Tour />
				</HeadingScope>
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
