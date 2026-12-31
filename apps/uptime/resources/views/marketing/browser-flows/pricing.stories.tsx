/**
 * A story for what a browser run costs and how often it can run.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import BrowserFlowsPricing from "~/resources/views/marketing/browser-flows/pricing";

export default {
	Band: () => (
		<BandPage>
			<BrowserFlowsPricing t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
