/**
 * The street map beside the ways of arriving.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { HeadingScope } from "@sdxc/ui";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { HOLLYHOCK_THEME } from "~/resources/views/demos/hollyhock/theme";
import { Visit } from "~/resources/views/demos/hollyhock/visit";

export default {
	usual: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...HOLLYHOCK_THEME}>
				<HeadingScope>
					<Visit />
				</HeadingScope>
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
