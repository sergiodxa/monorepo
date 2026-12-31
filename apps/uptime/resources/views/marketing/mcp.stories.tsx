/**
 * The MCP page whole, as a visitor sees it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL } from "~/app/test/stories";
import { MarketingPage } from "~/app/test/stories-public";
import McpView from "~/resources/views/marketing/mcp";

export default {
	Visitor: () => (
		<MarketingPage>
			<McpView isSignedIn={false} intl={STORY_INTL} />
		</MarketingPage>
	),
} satisfies Stories;
