/**
 * A story for the home page's three reasons to keep reading.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_LOCALE } from "~/app/test/stories";
import { BandPage, STORY_T } from "~/app/test/stories-public";
import { pricingCopyValues } from "~/resources/views/marketing/home";
import HomeBenefits from "~/resources/views/marketing/home/benefits";

/** The prices the copy quotes. */
const VALUES = pricingCopyValues(STORY_LOCALE);

export default {
	Band: () => (
		<BandPage>
			<HomeBenefits t={STORY_T} values={VALUES} />
		</BandPage>
	),
} satisfies Stories;
