/**
 * The reader's MCP address as a protected resource (RFC 9728): which server signs a person in
 * for it, which permissions exist, and the check every access token presented there must pass.
 * An AI tool holding only the address learns the rest from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ResourceServer } from "@sdxc/auth/resource-server";

import type { Permission } from "~/app/policies/permissions";

import { agentIssuer } from "~/app/initializers/issuer";
import routes from "~/routes/web";

/**
 * The permissions that open a tool or a resource here, which is what an AI tool may ask a
 * person for. The filter rules have no tool yet, so agreeing to one would grant nothing.
 */
const OFFERED: Permission[] = [
	"posts:read",
	"posts:write",
	"feeds:read",
	"feeds:write",
	"feeds:delete",
];

/**
 * The MCP address on `origin`, which every accepted token must name as its audience. It follows
 * the serving origin, so a token for production is refused by a local run and the other way round.
 *
 * @param origin - The origin the request reached.
 * @example let token = await agentResource(ctx.url.origin).verifyAccessToken(credential);
 */
export function agentResource(origin: string) {
	return new ResourceServer(agentIssuer(), {
		resource: new URL(routes.mcp.action.href(), origin),
		metadata: {
			scopesSupported: OFFERED,
			resourceName: { value: "Reader", translations: {} },
			resourceDocumentation: new URL(routes.docs.show.href({ slug: "agents" }), origin),
		},
	});
}
