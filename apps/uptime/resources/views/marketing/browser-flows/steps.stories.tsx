/**
 * A story for how a browser flow is set up, beside the terminal that types one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import BrowserFlowsSteps from "~/resources/views/marketing/browser-flows/steps";

export default {
	Band: () => (
		<BandPage>
			<BrowserFlowsSteps t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
