/**
 * The household key and the devices it opens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { HeadingScope } from "@sdxc/ui";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { Privacy } from "~/resources/views/demos/rooftree/privacy";
import { ROOFTREE_THEME } from "~/resources/views/demos/rooftree/theme";

export default {
	usual: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...ROOFTREE_THEME}>
				<HeadingScope>
					<Privacy />
				</HeadingScope>
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
