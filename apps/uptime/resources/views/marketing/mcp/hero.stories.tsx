/**
 * Stories for the MCP page's first screen, for a visitor and for a teammate with keys to manage.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL } from "~/app/test/stories";
import { BandPage } from "~/app/test/stories-public";
import McpHero from "~/resources/views/marketing/mcp/hero";

export default {
	Visitor: () => (
		<BandPage>
			<McpHero isSignedIn={false} intl={STORY_INTL} />
		</BandPage>
	),
	"Signed in": () => (
		<BandPage>
			<McpHero isSignedIn intl={STORY_INTL} />
		</BandPage>
	),
} satisfies Stories;
