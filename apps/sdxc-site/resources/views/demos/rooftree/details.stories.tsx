/**
 * The six small things, one coloured block each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { HeadingScope } from "@sdxc/ui";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { Details } from "~/resources/views/demos/rooftree/details";
import { ROOFTREE_THEME } from "~/resources/views/demos/rooftree/theme";

export default {
	usual: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...ROOFTREE_THEME}>
				<HeadingScope>
					<Details />
				</HeadingScope>
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
