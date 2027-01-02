/**
 * Access and parking as two cards.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { HeadingScope } from "@sdxc/ui";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { GettingIn } from "~/resources/views/demos/hollyhock/getting-in";
import { HOLLYHOCK_THEME } from "~/resources/views/demos/hollyhock/theme";

export default {
	usual: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...HOLLYHOCK_THEME}>
				<HeadingScope>
					<GettingIn />
				</HeadingScope>
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
