/**
 * Stories for how a team moves over, one for each scene beside the steps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import { comparisons } from "~/resources/content/marketing";
import ComparisonSteps from "~/resources/views/marketing/comparison/steps";

export default {
	UptimeRobot: () => (
		<BandPage>
			<ComparisonSteps slug="uptimerobot" steps={comparisons.uptimerobot!.steps} t={STORY_T} />
		</BandPage>
	),
	Pingdom: () => (
		<BandPage>
			<ComparisonSteps slug="pingdom" steps={comparisons.pingdom!.steps} t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
