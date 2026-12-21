/**
 * `/authorize/password/confirm` — proves the inbox before a password is added to a sign-in
 * GitHub proved. A password opens the account by its address alone, so it takes more than the
 * provider's word. The code goes to the account's own address, whoever asks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { HeldPassword } from "~/app/http/responses/held-sign-in";
import type { AppContext } from "~/app/initializers/router";

import { getEmailCode, unsetEmailCode } from "~/app/http/middleware/session";
import {
	getHeldPassword,
	markInboxProved,
	provedInbox,
	startOver,
} from "~/app/http/responses/held-sign-in";
import { admitSignIn } from "~/app/http/responses/page-policy";
import { EmailCodeVerifySchema, MailedCodeSchema } from "~/app/http/validators/email-code";
import { codeDigits, emailCodeRefusal } from "~/app/http/view-models/email-code";
import {
	normalizeEmailAddress,
	requestEmailCode,
	verifyEmailCode,
} from "~/app/services/email-code-sign-in";
import { logoSrc } from "~/app/services/logo-url";
import { spendRateLimit } from "~/app/services/rate-limit";
import DocumentLayout from "~/resources/layouts/document";
import PasswordConfirmView from "~/resources/views/password-confirm";
import routes from "~/routes/web";

/** The code this browser asked for to add a password to this very account, or `null`. */
function pendingCode({ subject }: HeldPassword) {
	let pending = getEmailCode("add-password");
	return pending?.address === normalizeEmailAddress(subject.email_address) ? pending : null;
}

/** Renders the page, asking for the code once one was sent. */
function confirmPage(ctx: AppContext, current: HeldPassword, error?: string) {
	let t = ctx.intl.t;
	let { client, authz } = current.held.parked;
	let sent = pendingCode(current) !== null;
	let address = current.subject.email_address;
	admitSignIn(ctx, { logoUrl: logoSrc(client), redirectUri: authz.redirectUri });

	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={t("passwordConfirm.title")}>
			<PasswordConfirmView
				app={{ name: client.name, logoUrl: logoSrc(client) }}
				title={t("passwordConfirm.title")}
				description={t(sent ? "passwordConfirm.sent" : "passwordConfirm.description", { address })}
				sent={sent}
				error={error ?? null}
				labels={{
					send: t("passwordConfirm.send"),
					resend: t("authorize.forms.emailCode.resend"),
					code: t("passwordConfirm.code"),
					digits: codeDigits(ctx),
					submit: t("passwordConfirm.submit"),
					back: t("passwordConfirm.back"),
				}}
			/>
		</DocumentLayout>,
		{ status: error ? 400 : 200, headers: { "Cache-Control": "private, no-store" } },
	);
}

/** Sends the browser to a page of this step, so a refresh re-runs a GET. */
function goTo(href: string): Response {
	return redirect(href, { status: redirect.Status.SeeOther });
}

export default createController(routes.passwordConfirm, {
	actions: {
		/** Shows the page, or goes on to the password once the inbox is proved. */
		index: async (ctx) => {
			let current = await getHeldPassword(ctx);
			if (!current) return startOver(ctx);
			if (provedInbox(current.held)) return goTo(routes.passwordOffer.index.href());
			return confirmPage(ctx, current);
		},

		/** Mails the code, or checks it and goes on to choosing the password. */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let current = await getHeldPassword(ctx);
			if (!current) return startOver(ctx);

			let form = await validate(ctx.formData, MailedCodeSchema);
			if (isFailure(form)) {
				return confirmPage(ctx, current, ctx.intl.t("authorize.errors.codeFormat"));
			}

			if (form.data.intent === "send") {
				let address = normalizeEmailAddress(current.subject.email_address);
				await requestEmailCode(ctx, address, "add-password");
				return goTo(routes.passwordConfirm.index.href());
			}

			let pending = pendingCode(current);
			if (!pending) return goTo(routes.passwordConfirm.index.href());

			let typed = await validate({ code: form.data.code }, EmailCodeVerifySchema);
			if (isFailure(typed)) {
				return confirmPage(ctx, current, ctx.intl.t("authorize.errors.codeFormat"));
			}

			let verified = await verifyEmailCode(ctx.models, pending, typed.data.code, Date.now());
			if (isFailure(verified)) {
				ctx.log.note("password_confirm.code_refused", { reason: verified.error.reason });
				ctx.audit.stranger("code.refused", {
					subjectId: current.subject.id,
					outcome: "refused",
				});
				return confirmPage(ctx, current, emailCodeRefusal(ctx, verified.error));
			}

			unsetEmailCode();
			markInboxProved(current.held);
			ctx.log.note("password_confirm.proved");
			return goTo(routes.passwordOffer.index.href());
		},
	},
});
