/**
 * A story for what the free week adds to a single check.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import TrialBenefits from "~/resources/views/trial/check/benefits";

export default {
	band: () => (
		<BandPage>
			<TrialBenefits t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
