/**
 * A story for the monitors the free week cannot demonstrate.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import TrialMore from "~/resources/views/trial/check/more";

export default {
	band: () => (
		<BandPage>
			<TrialMore t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
