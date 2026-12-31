/**
 * What a reader will know at the end of a guide, with code inside the sentences.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import GuideOutcomes from "~/resources/components/guide-outcomes";

export default {
	usual: () => (
		<GuideOutcomes
			outcomes={[
				"how `sdxc deploy` orders the build, the migrations and the release",
				"what the plan shows before anything runs",
				"how to skip a step, such as `--skip migrate`, for an app that has no database of its own to bring up to date",
			]}
		/>
	),
} satisfies Stories;
