/**
 * Uptime's MCP address as a protected resource (RFC 9728): which server signs a person in for
 * it, which permissions exist, and the check every access token presented there must pass. An
 * AI tool holding only the address learns the rest from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ResourceServer } from "@sdxc/auth/resource-server";

import { agentIssuer } from "~/app/initializers/issuer";
import { PERMISSION_NAMES } from "~/app/policies/permissions";
import routes from "~/routes/web";

/**
 * The MCP address on `origin`, which every accepted token must name as its audience. It follows
 * the serving origin, so a token for production is refused by a local run and the other way round.
 *
 * @param origin - The origin the request reached
 * @example let token = await mcpResourceServer(ctx.url.origin).verifyAccessToken(credential);
 */
export function mcpResourceServer(origin: string) {
	return new ResourceServer(agentIssuer(), {
		resource: new URL(routes.mcp.action.href(), origin),
		metadata: {
			scopesSupported: PERMISSION_NAMES,
			resourceName: { value: "Uptime", translations: {} },
			resourceDocumentation: new URL("/docs/guides/connect-an-ai-tool", origin),
		},
	});
}
