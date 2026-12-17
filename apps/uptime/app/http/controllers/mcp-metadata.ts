/**
 * The MCP address's RFC 9728 metadata, the document an AI tool reads after its first refused
 * request to learn where the person signs in and which permissions it may ask them for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { protectedResourceMetadata } from "@sdxc/well-known/oauth-protected-resource";
import { respond } from "@sdxc/well-known/response";
import { createAction } from "remix/router";

import { mcpResourceServer } from "~/app/services/mcp/resource-server";
import routes from "~/routes/web";

/** GET /.well-known/oauth-protected-resource/mcp — cacheable for an hour, with an ETag. */
export default createAction(routes.mcpMetadata, (ctx) =>
	respond(protectedResourceMetadata, mcpResourceServer(ctx.url.origin).metadata(), {
		request: ctx.request,
	}),
);
