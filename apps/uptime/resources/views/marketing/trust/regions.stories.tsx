/**
 * A story for the trust page's probe regions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import TrustRegions from "~/resources/views/marketing/trust/regions";

export default {
	Band: () => (
		<BandPage>
			<TrustRegions t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
