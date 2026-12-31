/**
 * A story for what the same setups cost on both sides.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_LOCALE } from "~/app/test/stories";
import { BandPage, STORY_T } from "~/app/test/stories-public";
import { comparisons } from "~/resources/content/marketing";
import ComparisonCosts from "~/resources/views/marketing/comparison/costs";

export default {
	Costs: () => (
		<BandPage>
			<ComparisonCosts
				competitor={comparisons.pingdom!.competitor}
				scenarios={comparisons.pingdom!.pricingScenarios!}
				t={STORY_T}
				locale={STORY_LOCALE}
			/>
		</BandPage>
	),
} satisfies Stories;
