/**
 * The OAuth authorization server metadata (RFC 8414) AI tools read before they connect. It describes
 * what a tool can use here under an issuer that matches its own address; apps read the OpenID
 * Connect document instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ok } from "@sdxc/http/response/json";
import { createAction } from "remix/router";

import { AGENT_METADATA } from "~/config/agents";
import routes from "~/routes/web";

/** GET /.well-known/oauth-authorization-server, readable by tools that run in a browser. */
export default createAction(routes.wellKnown.oauthAuthorizationServer, () =>
	ok(AGENT_METADATA, { headers: { "Access-Control-Allow-Origin": "*" } }),
);
