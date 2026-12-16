/**
 * The sign-in page for a parked authorization request, in either step: the first screen
 * with the email-code form and the providers, or the code form for the address a code was
 * just sent to. Every controller in the sign-in flow renders through it, so both agree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AuthzState } from "~/app/http/middleware/session";
import type { AppContext } from "~/app/initializers/router";
import type { SelectClient } from "~/database/schema";
import type { SignInStep } from "~/resources/views/authorize";

import { getAuthz } from "~/app/http/middleware/session";
import { issuePasskeySignIn } from "~/app/services/passkeys";
import DocumentLayout from "~/resources/layouts/document";
import AuthorizeView from "~/resources/views/authorize";
import routes from "~/routes/web";

/** What a sign-in page render varies by beyond the client and the parked request. */
export interface SignInPageOptions {
	/** Which step to show; the first one unless a code was just sent. */
	step?: SignInStep;
	/** Why the previous attempt was refused, already translated, when this is a re-render. */
	error?: string;
	/** The status to answer with; `200` unless the page reports a refused attempt. */
	status?: number;
}

/** The authorization request parked in this browser's session and the client it is for. */
export interface ParkedSignIn {
	authz: AuthzState;
	client: SelectClient;
}

/**
 * The authorization request this browser is signing in for, or `null` when none is parked
 * or its client was deleted since. Every step after `/authorize` answers only with one.
 */
export async function getParkedSignIn(ctx: AppContext): Promise<ParkedSignIn | null> {
	let authz = getAuthz();
	if (!authz) return null;

	let client = await ctx.models.clients.find(authz.clientId);
	if (!client) return null;

	ctx.log.set({ client: { id: authz.clientId } });
	return { authz, client };
}

/**
 * The host a person is sent back to once signed in, or `null` when that is this server's
 * own account area. An address with no host, such as a native app's scheme, reads as `null`
 * too, since there is no site to name.
 */
export function getReturnHost(ctx: AppContext, redirectUri: string): string | null {
	if (!URL.canParse(redirectUri)) return null;
	let url = new URL(redirectUri);
	if (url.protocol !== "https:" && url.protocol !== "http:") return null;
	return url.origin === ctx.url.origin ? null : url.host;
}

/**
 * The address that returns a person to the sign-in they left, from a page beside the flow.
 * It restates the parked request, so they still end at the app that sent them; with nothing
 * parked it starts this server's own sign-in.
 */
export function getSignInHref(): string {
	let authz = getAuthz();
	if (!authz) return routes.authorize.index.href();

	let params = new URLSearchParams({
		response_type: "code",
		client_id: authz.clientId,
		redirect_uri: authz.redirectUri,
		state: authz.state,
	});
	if (authz.scope) params.set("scope", authz.scope.join(" "));
	if (authz.nonce) params.set("nonce", authz.nonce);
	if (authz.responseMode) params.set("response_mode", authz.responseMode);
	if (authz.prompt) params.set("prompt", authz.prompt.join(" "));
	if (authz.codeChallenge) params.set("code_challenge", authz.codeChallenge);
	if (authz.codeChallengeMethod) params.set("code_challenge_method", authz.codeChallengeMethod);

	return `${routes.authorize.index.href()}?${params}`;
}

/**
 * Renders the sign-in page for a parked authorization request. The code step's heading
 * names the address the code went to, so a mistyped address is noticed before the person
 * waits for a message that is not coming.
 */
export function signInPage(
	ctx: AppContext,
	client: SelectClient,
	authz: AuthzState,
	options: SignInPageOptions = {},
): Response | Promise<Response> {
	let step: SignInStep = options.step ?? { kind: "email" };
	let t = ctx.intl.t;

	let passkeyOptions = step.kind === "email" ? issuePasskeySignIn(ctx) : null;

	let description =
		step.kind === "code"
			? t("authorize.header.codeDescription", { address: step.address })
			: client.description;
	let returnHost = getReturnHost(ctx, authz.redirectUri);
	let title = t("authorize.header.title", { client: client.name });

	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={title}>
			<AuthorizeView
				clientName={client.name}
				clientLogoUrl={client.logo_url}
				title={step.kind === "code" ? t("authorize.header.codeTitle") : title}
				description={description}
				returnsTo={returnHost ? t("authorize.header.returnsTo", { host: returnHost }) : null}
				showRegistration={authz.prompt?.includes("create") ?? false}
				error={options.error ?? null}
				step={step}
				passkeyOptions={passkeyOptions}
				labels={{
					name: {
						label: t("authorize.forms.credentials.fields.name.label"),
						placeholder: t("authorize.forms.credentials.fields.name.placeholder"),
					},
					username: {
						label: t("authorize.forms.credentials.fields.username.label"),
						placeholder: t("authorize.forms.credentials.fields.username.placeholder"),
					},
					email: {
						label: t("authorize.forms.credentials.fields.email.label"),
						placeholder: t("authorize.forms.credentials.fields.email.placeholder"),
					},
					password: {
						label: t("authorize.forms.credentials.fields.password.label"),
						placeholder: t("authorize.forms.credentials.fields.password.placeholder"),
					},
					submit: t("authorize.forms.credentials.cta"),
					github: t("authorize.forms.github.cta"),
					separator: t("authorize.forms.separator"),
					passwordSeparator: t("authorize.forms.passwordSeparator"),
					forgotPassword: t("password.forgot.link"),
					emailCode: {
						email: {
							label: t("authorize.forms.emailCode.email.label"),
							placeholder: t("authorize.forms.emailCode.email.placeholder"),
						},
						send: t("authorize.forms.emailCode.send"),
						code: {
							label: t("authorize.forms.emailCode.code.label"),
							placeholder: t("authorize.forms.emailCode.code.placeholder"),
						},
						verify: t("authorize.forms.emailCode.verify"),
						resend: t("authorize.forms.emailCode.resend"),
						changeEmail: t("authorize.forms.emailCode.changeEmail"),
					},
					passkey: {
						cta: t("authorize.forms.passkey.cta"),
						failed: t("authorize.forms.passkey.failed"),
					},
				}}
			/>
		</DocumentLayout>,
		{ status: options.status ?? 200 },
	);
}
