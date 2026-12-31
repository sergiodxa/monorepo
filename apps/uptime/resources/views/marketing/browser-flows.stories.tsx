/**
 * The browser flows page whole, as a visitor sees it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, MarketingPage } from "~/app/test/stories-public";
import BrowserFlowsView from "~/resources/views/marketing/browser-flows";

export default {
	visitor: () => (
		<MarketingPage>
			<BrowserFlowsView isSignedIn={false} t={STORY_T} />
		</MarketingPage>
	),
} satisfies Stories;
