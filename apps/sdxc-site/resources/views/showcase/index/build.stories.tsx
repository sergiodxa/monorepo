/**
 * The showcase's closing invitation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock } from "~/app/test/stories";
import ShowcaseBuild from "~/resources/views/showcase/index/build";

export default {
	usual: () => (
		<StoryBlock>
			<ShowcaseBuild />
		</StoryBlock>
	),
} satisfies Stories;
