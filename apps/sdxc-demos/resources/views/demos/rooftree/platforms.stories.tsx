/**
 * The platform tiles over the figures behind them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { HeadingScope } from "@sdxc/ui";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { Platforms } from "~/resources/views/demos/rooftree/platforms";
import { ROOFTREE_THEME } from "~/resources/views/demos/rooftree/theme";

export default {
	usual: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...ROOFTREE_THEME}>
				<HeadingScope>
					<Platforms />
				</HeadingScope>
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
