/**
 * A story for the trust page's facts a reader can check.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import TrustAccountability from "~/resources/views/marketing/trust/accountability";

export default {
	Band: () => (
		<BandPage>
			<TrustAccountability t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
