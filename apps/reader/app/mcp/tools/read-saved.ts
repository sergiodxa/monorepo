/**
 * Answers `read_saved`: the shelf of posts the reader chose to keep, which no rule that
 * deletes a post reaches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createTool } from "@sdxc/mcp/server";

import { needs } from "~/app/mcp/agent";
import { agentPage, agentStore } from "~/app/mcp/page";
import toolset from "~/app/mcp/tools";
import abilities from "~/app/policies/abilities";

/** One page of the shelf, newest first. */
export default createTool(toolset.readSaved, {
	...needs(abilities.library.readPosts),
	handler: async (ctx) =>
		agentPage(
			await agentStore().savedQueue({
				limit: ctx.input.limit,
				cursor: ctx.input.cursor ?? null,
			}),
		),
});
