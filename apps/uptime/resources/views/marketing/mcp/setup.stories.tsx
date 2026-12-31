/**
 * A story for how to connect an agent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import McpSetup from "~/resources/views/marketing/mcp/setup";

export default {
	band: () => (
		<BandPage>
			<McpSetup t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
