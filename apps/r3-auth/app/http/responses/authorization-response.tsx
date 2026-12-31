/**
 * Delivering an authorization response to a relying party in the response mode it
 * asked for: query parameters, a URL fragment, or a self-submitting form post.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { I18n } from "@sdxc/i18n";
import type { CspPatchContext } from "@sdxc/security-headers/csp-patch";
import type { RemixNode } from "remix/component";
import type { Renderer } from "remix/middleware/render";
import type { RequestContext } from "remix/router";

import { redirect } from "@sdxc/http/response";
import { getCspNonce } from "remix/middleware/csp";

import type { ResponseMode } from "~/app/http/middleware/session";

import { admitFormPost } from "~/app/http/responses/page-policy";
import { ISSUER } from "~/config/oidc";
import FormPostView from "~/resources/views/form-post";

/**
 * Headers a form-post response carries. The page holds an authorization code, so it must
 * reach only the browser that asked for it.
 */
const NO_STORE_HEADERS = { "Cache-Control": "no-store", Pragma: "no-cache" };

/**
 * The slice of request context this module reads. Params and middleware entries stay open so
 * `getCspNonce(ctx)` accepts the router's `RequestContextWithEntries` the same way Remix's CSP
 * helpers do.
 */
export type AuthorizationResponseContext = RequestContext<any, any> &
	CspPatchContext & {
		assets: DocumentAssets;
		render: Renderer<RemixNode>;
		intl: I18n;
	};

/**
 * Sends the authorization response parameters back to a relying party, always with `iss`
 * set to the discovery `issuer` (RFC 9207), on success and error alike, so a client can
 * detect a response that a different authorization server produced (mix-up attack).
 * In `fragment` mode the parameters are merged into whatever hash the registered redirect
 * URI already carries, since the client may route its callback on that hash.
 *
 * @param ctx - Request context, used to render the form-post page.
 * @param redirectUri - The client's registered redirect URI, already validated.
 * @param params - The response parameters, such as `code` and `state`, or an `error`; `iss` is added here.
 * @param responseMode - How the client asked to receive them; defaults to `query`.
 * @param issuer - The issuer the client read this server's metadata under; apps use the default.
 * @returns A redirect for `query` and `fragment`, or the form-post page.
 */
export async function authorizationResponse(
	ctx: AuthorizationResponseContext,
	redirectUri: string,
	params: Record<string, string>,
	responseMode: ResponseMode = "query",
	issuer: string = ISSUER,
): Promise<Response> {
	let fields = { ...params, iss: issuer };

	if (responseMode === "form_post") {
		admitFormPost(ctx, redirectUri);
		return await ctx.render(
			<FormPostView
				assets={ctx.assets}
				action={redirectUri}
				params={fields}
				title={ctx.intl.t("authorize.formPost.title")}
				submitLabel={ctx.intl.t("authorize.formPost.submit")}
				noscriptMessage={ctx.intl.t("authorize.formPost.noscript")}
				nonce={getCspNonce(ctx) ?? ""}
			/>,
			{ headers: NO_STORE_HEADERS },
		);
	}

	let url = new URL(redirectUri);

	if (responseMode === "fragment") {
		let fragment = new URLSearchParams(url.hash.replace(/^#/, ""));
		for (let [key, value] of Object.entries(fields)) fragment.set(key, value);
		url.hash = fragment.toString();
	} else {
		for (let [key, value] of Object.entries(fields)) url.searchParams.set(key, value);
	}

	/**
	 * See Other guarantees the callback is fetched with `GET` whichever request produced
	 * this response, which matters because this same function answers the `POST` sign-in
	 * form, where a method-preserving redirect would re-POST the credentials to a client.
	 */
	return redirect(url.toString(), {
		status: redirect.Status.SeeOther,
		headers: NO_STORE_HEADERS,
	});
}
