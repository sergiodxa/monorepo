/**
 * A story for the trust page's opening line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import TrustHero from "~/resources/views/marketing/trust/hero";

export default {
	Band: () => (
		<BandPage>
			<TrustHero t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
