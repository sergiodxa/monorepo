/**
 * A story for when a flow needs a browser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage } from "~/app/test/stories-public";
import BrowserFlowsContrast from "~/resources/views/marketing/browser-flows/contrast";

export default {
	Band: () => (
		<BandPage>
			<BrowserFlowsContrast />
		</BandPage>
	),
} satisfies Stories;
