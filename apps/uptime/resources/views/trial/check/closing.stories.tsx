/**
 * A story for the trial's closing invitation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_LOCALE } from "~/app/test/stories";
import { BandPage, STORY_T } from "~/app/test/stories-public";
import TrialClosing from "~/resources/views/trial/check/closing";

export default {
	Band: () => (
		<BandPage>
			<TrialClosing t={STORY_T} locale={STORY_LOCALE} />
		</BandPage>
	),
} satisfies Stories;
