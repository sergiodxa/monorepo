/**
 * The page between an app and someone already signed in who has never opened it: it names the app
 * and the account before either learns of the other. It is asked once per app, and again after
 * the person removes the app's access from their account.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AuthzState } from "~/app/http/middleware/session";
import type { AppContext } from "~/app/initializers/router";
import type { SelectClient } from "~/database/schema";

import { setAuthz } from "~/app/http/middleware/session";
import { admitSignIn } from "~/app/http/responses/page-policy";
import { getReturnHost, getSignInHref } from "~/app/http/responses/sign-in-page";
import { logoSrc } from "~/app/services/logo-url";
import { personLetter } from "~/app/services/person-letter";
import { pictureSrc } from "~/app/services/picture-url";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";
import DocumentLayout from "~/resources/layouts/document";
import ContinueView from "~/resources/views/continue";
import routes from "~/routes/web";

/**
 * Whether the person has yet to say they want this app. This server's own account area is never
 * asked about, since every account has it.
 */
export async function awaitsContinue(
	ctx: AppContext,
	subjectId: string,
	client: SelectClient,
): Promise<boolean> {
	if (client.id === AUTH_SERVER_CLIENT_ID) return false;
	return !(await ctx.models.grants.hasConsented(subjectId, client.id));
}

/** Parks the request and asks, or answers `null` when the account is gone. */
export async function continuePage(
	ctx: AppContext,
	{ client, authz, subjectId }: { client: SelectClient; authz: AuthzState; subjectId: string },
): Promise<Response | null> {
	let subject = await ctx.models.subjects.find(subjectId);
	if (!subject) return null;

	setAuthz(authz);
	admitSignIn(ctx, { logoUrl: logoSrc(client), redirectUri: authz.redirectUri });
	ctx.log.note("oidc.authorize.continue_asked");

	let t = ctx.intl.t;
	let title = t("continueTo.title", { client: client.name });
	let returnHost = getReturnHost(ctx, authz.redirectUri);

	/** The same request, asking for a sign-in even though somebody is signed in. */
	let otherAccount = new URL(getSignInHref(), ctx.url.origin);
	otherAccount.searchParams.set("prompt", "login");

	return await ctx.render(
		<DocumentLayout assets={ctx.assets} title={title}>
			<ContinueView
				app={{ id: client.id, name: client.name, logoUrl: logoSrc(client) }}
				account={{
					name: subject.display_name,
					email: subject.email_address,
					picture: pictureSrc(subject),
					letter: personLetter(subject),
				}}
				action={routes.continueTo.href()}
				otherAccountHref={otherAccount.pathname + otherAccount.search}
				title={title}
				description={client.description}
				returnsTo={returnHost ? t("continueTo.returnsTo", { host: returnHost }) : null}
				labels={{
					signedInAs: t("continueTo.signedInAs"),
					submit: t("continueTo.submit"),
					otherAccount: t("continueTo.otherAccount"),
				}}
			/>
		</DocumentLayout>,
		{ headers: { "Cache-Control": "private, no-store" } },
	);
}
