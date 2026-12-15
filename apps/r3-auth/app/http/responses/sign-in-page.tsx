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
			: t("authorize.header.description");

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={t("authorize.header.title", { client: client.name })}
		>
			<AuthorizeView
				clientName={client.name}
				clientDescription={client.description}
				clientLogoUrl={client.logo_url}
				title={
					step.kind === "code" ? t("authorize.header.codeTitle") : t("authorize.header.titleShort")
				}
				description={description}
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
