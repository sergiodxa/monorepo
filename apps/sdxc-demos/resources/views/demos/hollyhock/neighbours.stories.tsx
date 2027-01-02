/**
 * The warmest note over the row of the others.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { HeadingScope } from "@sdxc/ui";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { Neighbours } from "~/resources/views/demos/hollyhock/neighbours";
import { HOLLYHOCK_THEME } from "~/resources/views/demos/hollyhock/theme";

export default {
	usual: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...HOLLYHOCK_THEME}>
				<HeadingScope>
					<Neighbours />
				</HeadingScope>
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
