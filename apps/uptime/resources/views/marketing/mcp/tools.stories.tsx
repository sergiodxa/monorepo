/**
 * A story for what the MCP server's tools reach.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import McpTools from "~/resources/views/marketing/mcp/tools";

export default {
	Band: () => (
		<BandPage>
			<McpTools t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
