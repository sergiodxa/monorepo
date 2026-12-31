/**
 * A story for the home page's main capabilities, each with a picture of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import HomeFeatures from "~/resources/views/marketing/home/features";

export default {
	Band: () => (
		<BandPage>
			<HomeFeatures t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
