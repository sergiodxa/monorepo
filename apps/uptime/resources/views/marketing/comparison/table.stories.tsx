/**
 * Stories for the head-to-head table, against a short list of differences and a long one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import { comparisons } from "~/resources/content/marketing";
import ComparisonTable from "~/resources/views/marketing/comparison/table";

export default {
	uptimeRobot: () => (
		<BandPage>
			<ComparisonTable
				competitor={comparisons.uptimerobot!.competitor}
				summary={comparisons.uptimerobot!.summary}
				rows={comparisons.uptimerobot!.rows}
				t={STORY_T}
			/>
		</BandPage>
	),
	datadog: () => (
		<BandPage>
			<ComparisonTable
				competitor={comparisons.datadog!.competitor}
				summary={comparisons.datadog!.summary}
				rows={comparisons.datadog!.rows}
				t={STORY_T}
			/>
		</BandPage>
	),
} satisfies Stories;
