/**
 * A story for the flows a reader can paste.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage } from "~/app/test/stories-public";
import BrowserFlowsExamples from "~/resources/views/marketing/browser-flows/examples";

export default {
	band: () => (
		<BandPage>
			<BrowserFlowsExamples />
		</BandPage>
	),
} satisfies Stories;
