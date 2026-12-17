/**
 * The sign-in page for a parked authorization request, at whichever step the person is: the
 * address, its password, or the code mailed to it. Every controller in the sign-in flow
 * renders through it, so the steps agree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AuthzState } from "~/app/http/middleware/session";
import type { AppContext } from "~/app/initializers/router";
import type { BotCheckRefusal } from "~/app/services/bot-check";
import type { SelectClient } from "~/database/schema";
import type { SignInStep } from "~/resources/views/authorize";

import { getAuthz } from "~/app/http/middleware/session";
import { botCheckField } from "~/app/http/responses/bot-check";
import { readLastSignIn } from "~/app/http/responses/last-sign-in";
import { admitSignIn } from "~/app/http/responses/page-policy";
import { codeDigits } from "~/app/http/view-models/email-code";
import { unknownPasskey } from "~/app/http/view-models/passkey-signal";
import { DOCUMENT_LOAD } from "~/app/services/document-load";
import { logoSrc } from "~/app/services/logo-url";
import { issuePasskeySignIn } from "~/app/services/passkeys";
import DocumentLayout from "~/resources/layouts/document";
import AuthorizeView from "~/resources/views/authorize";
import routes from "~/routes/web";

/** What a sign-in page render varies by beyond the client and the parked request. */
export interface SignInPageOptions {
	/** Which step to show; the first one unless an address was given. */
	step?: SignInStep;
	/** Why what was typed was refused, already translated; it shows under its field. */
	error?: string;
	/** Why the check for bots held the address back; it shows with the check. */
	botRefusal?: BotCheckRefusal | null;
	/** Why the passkey was refused, already translated; it shows at the top of the card. */
	passkeyError?: string;
	/** A passkey this server does not hold, for the browser to stop offering. */
	unknownPasskey?: string | null;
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
	if (!authz) return routes.authorize.href();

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

	if (authz.acrValues) params.set("acr_values", authz.acrValues.join(" "));
	if (authz.maxAge !== undefined) params.set("max_age", String(authz.maxAge));

	return `${routes.authorize.href()}?${params}`;
}

/**
 * Renders the sign-in page for a parked authorization request. Past the first step the
 * heading names the address given, so a mistyped one is noticed before the person waits for
 * a message that is not coming.
 */
export async function signInPage(
	ctx: AppContext,
	client: SelectClient,
	authz: AuthzState,
	options: SignInPageOptions = {},
): Promise<Response> {
	let step: SignInStep = options.step ?? { kind: "email" };
	let t = ctx.intl.t;

	let passkeyOptions = step.kind === "email" ? issuePasskeySignIn(ctx) : null;

	let title = t("authorize.header.title", { client: client.name });
	let heading = { title, description: client.description };
	if (step.kind === "password") {
		heading = { title: t("authorize.header.passwordTitle"), description: step.address };
	}
	if (step.kind === "code") {
		heading = {
			title: t("authorize.header.codeTitle"),
			description: t("authorize.header.codeDescription", { address: step.address }),
		};
	}
	let returnHost = getReturnHost(ctx, authz.redirectUri);

	admitSignIn(
		ctx,
		{ logoUrl: logoSrc(client), redirectUri: authz.redirectUri },
		{ github: step.kind === "email" },
	);

	return await ctx.render(
		<DocumentLayout assets={ctx.assets} title={title}>
			<AuthorizeView
				clientName={client.name}
				clientLogoUrl={logoSrc(client)}
				title={heading.title}
				description={heading.description}
				returnsTo={returnHost ? t("authorize.header.returnsTo", { host: returnHost }) : null}
				error={options.error ?? null}
				passkeyError={options.passkeyError ?? null}
				step={step}
				lastUsed={step.kind === "email" ? await readLastSignIn(ctx.request) : null}
				intl={ctx.intl}
				botCheck={step.kind === "email" ? botCheckField(ctx, "signIn", options.botRefusal) : null}
				passkeyOptions={passkeyOptions}
				passkeySignal={options.unknownPasskey ? unknownPasskey(ctx, options.unknownPasskey) : null}
				labels={{
					github: t("authorize.forms.github.cta"),
					lastUsed: t("authorize.forms.lastUsed"),
					separator: t("authorize.forms.separator"),
					next: t("authorize.forms.next"),
					changeEmail: t("authorize.forms.changeEmail"),
					password: {
						label: t("authorize.forms.password.label"),
						show: t("passwordField.show"),
						emailCode: t("authorize.forms.password.emailCode"),
						forgot: t("password.forgot.link"),
					},
					recover: t("recover.link"),
					emailCode: {
						email: {
							label: t("authorize.forms.emailCode.email.label"),
							placeholder: t("authorize.forms.emailCode.email.placeholder"),
						},
						code: {
							label: t("authorize.forms.emailCode.code.label"),
							digits: codeDigits(ctx),
						},
						resend: t("authorize.forms.emailCode.resend"),
					},
					passkey: {
						cta: t("authorize.forms.passkey.cta"),
						failed: t("authorize.forms.passkey.failed"),
					},
				}}
			/>
		</DocumentLayout>,
		{ status: options.status ?? 200, headers: DOCUMENT_LOAD },
	);
}
