/**
 * Stories for the home page's price: one monitor inside the included checks, and a team that
 * pays for more.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { estimateFromQuery } from "~/app/services/pricing-estimate";
import { STORY_LOCALE } from "~/app/test/stories";
import { BandPage, STORY_T, STORY_BILL_FRAME } from "~/app/test/stories-public";
import { pricingCopyValues } from "~/resources/views/marketing/home";
import HomePricing from "~/resources/views/marketing/home/pricing";

/** The prices the copy quotes. */
const VALUES = pricingCopyValues(STORY_LOCALE);

export const frames = STORY_BILL_FRAME;

export default {
	"One monitor": () => (
		<BandPage>
			<HomePricing
				estimate={estimateFromQuery(new URLSearchParams("m=5"))}
				t={STORY_T}
				values={VALUES}
			/>
		</BandPage>
	),
	"Beyond the included checks": () => (
		<BandPage>
			<HomePricing
				estimate={estimateFromQuery(new URLSearchParams("m=1&m=1&m=1&m=5&m=30"))}
				t={STORY_T}
				values={VALUES}
			/>
		</BandPage>
	),
} satisfies Stories;
