/**
 * The endpoint, the shell line and the two client configurations, which scroll sideways on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StorySection } from "~/app/test/stories";
import Mcp from "~/resources/views/home/mcp";

export default {
	usual: () => (
		<StorySection>
			<Mcp />
		</StorySection>
	),
} satisfies Stories;
