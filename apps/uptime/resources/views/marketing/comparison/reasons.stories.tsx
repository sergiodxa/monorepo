/**
 * A story for why teams move over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import { comparisons } from "~/resources/content/marketing";
import ComparisonReasons from "~/resources/views/marketing/comparison/reasons";

export default {
	reasons: () => (
		<BandPage>
			<ComparisonReasons features={comparisons.uptimerobot!.features} t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
