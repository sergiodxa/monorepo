/**
 * The closing call back to the pickup order.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { HeadingScope } from "@sdxc/ui";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { Closing } from "~/resources/views/demos/hollyhock/closing";
import { HOLLYHOCK_THEME } from "~/resources/views/demos/hollyhock/theme";

export default {
	usual: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...HOLLYHOCK_THEME}>
				<HeadingScope>
					<Closing />
				</HeadingScope>
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
