/**
 * A story for the home page's band about sign-in and API flows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import HomeFlows from "~/resources/views/marketing/home/flows";

export default {
	band: () => (
		<BandPage>
			<HomeFlows t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
