/**
 * A story for where the other product is the better pick.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import { comparisons } from "~/resources/content/marketing";
import ComparisonHonestTake from "~/resources/views/marketing/comparison/honest-take";

export default {
	caveats: () => (
		<BandPage>
			<ComparisonHonestTake
				competitor={comparisons.datadog!.competitor}
				caveats={comparisons.datadog!.honestTake!}
				t={STORY_T}
			/>
		</BandPage>
	),
} satisfies Stories;
