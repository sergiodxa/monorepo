/**
 * A story for the home page's list of smaller capabilities.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import HomeCapabilities from "~/resources/views/marketing/home/capabilities";

export default {
	band: () => (
		<BandPage>
			<HomeCapabilities t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
