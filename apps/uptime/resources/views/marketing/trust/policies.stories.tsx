/**
 * A story for the trust page's policies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import TrustPolicies from "~/resources/views/marketing/trust/policies";

export default {
	Band: () => (
		<BandPage>
			<TrustPolicies t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
