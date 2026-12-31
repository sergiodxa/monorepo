/**
 * A story for the links to the other comparisons.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import ComparisonOthers from "~/resources/views/marketing/comparison/others";

export default {
	links: () => (
		<BandPage>
			<ComparisonOthers slug="uptimerobot" t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
