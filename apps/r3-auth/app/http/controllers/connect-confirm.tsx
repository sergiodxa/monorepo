/**
 * `/authorize/provider/confirm` — proves the address another provider gave, then signs the
 * person in with that provider: to the account with that address, or to a new one. A new code
 * is offered only once the last one stopped working.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { PendingConnection } from "~/app/http/middleware/session";
import type { ParkedSignIn } from "~/app/http/responses/sign-in-page";
import type { AppContext } from "~/app/initializers/router";

import {
	getEmailCode,
	unsetEmailCode,
	unsetPendingConnection,
} from "~/app/http/middleware/session";
import {
	confirmCodeWorks,
	getConfirmable,
	sendConfirmCode,
} from "~/app/http/responses/connect-confirm";
import { completeProvedSignIn, proveFirstStep, startOver } from "~/app/http/responses/held-sign-in";
import { admitSignIn } from "~/app/http/responses/page-policy";
import { reservedAddressPage } from "~/app/http/responses/reserved-address";
import { getParkedSignIn, getSignInHref } from "~/app/http/responses/sign-in-page";
import { authorizationError } from "~/app/http/responses/subject-sign-in";
import { EmailCodeVerifySchema, MailedCodeSchema } from "~/app/http/validators/email-code";
import { codeDigits, emailCodeRefusal } from "~/app/http/view-models/email-code";
import { verifyEmailCode } from "~/app/services/email-code-sign-in";
import { resolveConfirmedIdentity } from "~/app/services/github-login";
import { logoSrc } from "~/app/services/logo-url";
import { spendRateLimit } from "~/app/services/rate-limit";
import { ReservedAddressError } from "~/app/services/reserved-address";
import { countRefusal } from "~/app/services/sign-in-count";
import { providerName } from "~/config/providers";
import DocumentLayout from "~/resources/layouts/document";
import ConnectConfirmView from "~/resources/views/connect-confirm";
import routes from "~/routes/web";

/** The waiting provider sign-in with the request it answers. */
interface Confirming {
	pending: PendingConnection;
	parked: ParkedSignIn;
}

/** What this browser is confirming, or `null` when there is nothing to continue. */
async function getConfirming(ctx: AppContext): Promise<Confirming | null> {
	let pending = getConfirmable();
	let parked = pending && (await getParkedSignIn(ctx));
	return pending && parked ? { pending, parked } : null;
}

/**
 * Renders the step: the code's field while one works, and otherwise the button for a new one,
 * under the reason the last one is over.
 */
async function confirmPage(ctx: AppContext, { pending, parked }: Confirming, error?: string) {
	let t = ctx.intl.t;
	let { client, authz } = parked;
	let works = await confirmCodeWorks(ctx, pending.address);
	let names = { address: pending.address, provider: providerName(pending.provider) };
	admitSignIn(ctx, { logoUrl: logoSrc(client), redirectUri: authz.redirectUri });

	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={t("connectConfirm.title")}>
			<ConnectConfirmView
				app={{ name: client.name, logoUrl: logoSrc(client) }}
				title={t("connectConfirm.title")}
				description={
					works ? t("connectConfirm.sent", names) : (error ?? t("connectConfirm.ask", names))
				}
				sent={works}
				error={error ?? null}
				back={{ label: t("connectConfirm.back"), href: getSignInHref() }}
				labels={{
					send: t("connectConfirm.send"),
					resend: null,
					code: t("connectConfirm.code"),
					digits: codeDigits(ctx),
					submit: t("connectConfirm.submit"),
					help: t("connectConfirm.help"),
				}}
			/>
		</DocumentLayout>,
		{ status: error ? 400 : 200, headers: { "Cache-Control": "private, no-store" } },
	);
}

export default createController(routes.connectConfirm, {
	actions: {
		/** Shows the step, or starts the sign-in again when there is nothing to confirm. */
		index: async (ctx) => {
			let current = await getConfirming(ctx);
			return current ? await confirmPage(ctx, current) : startOver(ctx);
		},

		/** Checks the code and finishes the sign-in, or mails another when the last one is over. */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let current = await getConfirming(ctx);
			if (!current) return startOver(ctx);
			let { pending, parked } = current;

			let form = await validate(ctx.formData, MailedCodeSchema);
			if (isFailure(form)) {
				return await confirmPage(ctx, current, ctx.intl.t("authorize.errors.codeFormat"));
			}

			if (form.data.intent === "send") {
				await sendConfirmCode(ctx, pending.address);
				if (!(await confirmCodeWorks(ctx, pending.address))) {
					return await confirmPage(ctx, current, ctx.intl.t("connectConfirm.limited"));
				}
				return redirect(routes.connectConfirm.index.href(), { status: redirect.Status.SeeOther });
			}

			let code = getEmailCode("connect-provider");
			if (code?.address !== pending.address) return await confirmPage(ctx, current);

			let typed = await validate({ code: form.data.code }, EmailCodeVerifySchema);
			if (isFailure(typed)) {
				return await confirmPage(ctx, current, ctx.intl.t("authorize.errors.codeFormat"));
			}

			let verified = await verifyEmailCode(ctx.models, code, typed.data.code, Date.now());
			if (isFailure(verified)) {
				ctx.log.note("auth.provider.confirm_refused", { reason: verified.error.reason });
				await countRefusal(ctx, "email");
				ctx.audit.stranger("sign_in.refused", {
					address: pending.address,
					clientId: parked.client.id,
					outcome: "refused",
					details: { method: "email" },
				});
				return await confirmPage(ctx, current, emailCodeRefusal(ctx, verified.error));
			}

			unsetEmailCode();
			unsetPendingConnection();
			ctx.log.note("auth.provider.confirmed");

			let subject = await resolveConfirmedIdentity(ctx, pending);
			if (isFailure(subject)) {
				if (subject.error instanceof ReservedAddressError) {
					return await reservedAddressPage(ctx, subject.error.as);
				}
				return await authorizationError(ctx, parked.authz, subject.error);
			}

			return await completeProvedSignIn(ctx, parked.authz, {
				...proveFirstStep(subject.data.id, "fed"),
				methods: ["fed", "email"],
				unnamed: subject.data.unnamed,
			});
		},
	},
});
