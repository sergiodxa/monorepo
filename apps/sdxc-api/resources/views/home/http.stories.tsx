/**
 * One paid exchange over plain HTTP.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StorySection } from "~/app/test/stories";
import Http from "~/resources/views/home/http";

export default {
	usual: () => (
		<StorySection>
			<Http />
		</StorySection>
	),
} satisfies Stories;
