/**
 * A story for the home page's band about the API and the MCP server.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import HomeAgents from "~/resources/views/marketing/home/agents";

export default {
	band: () => (
		<BandPage>
			<HomeAgents t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
