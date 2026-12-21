/**
 * `/account/password` — changes the signed-in subject's password, given the current one. The
 * browser that made the change stays signed in and every other session ends. Someone with no
 * password is offered the emailed link that creates one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { password } from "@sdxc/crypto";
import { redirect } from "@sdxc/http/response";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { AccountPasswordView as View } from "~/resources/views/account/password";

import emails from "~/app/emails";
import subjectAccess from "~/app/http/middleware/access";
import { requireSecondStepWhenOn } from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { returnHere } from "~/app/http/middleware/return-here";
import { rotateSession } from "~/app/http/middleware/session";
import { ChangePasswordSchema } from "~/app/http/validators/password";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import { newPasswordField } from "~/app/http/view-models/new-password-field";
import { createOidcProvider } from "~/app/models/oidc-storage";
import { checkNewPassword, passwordRefusalMessage } from "~/app/services/password-policy";
import { spendRateLimit } from "~/app/services/rate-limit";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";
import AccountLayout from "~/resources/layouts/account";
import AccountPasswordView from "~/resources/views/account/password";
import routes from "~/routes/web";

/** Query parameter the redirect after a change carries, so the page confirms it. */
const CHANGED_PARAM = "changed";

/** Why a change was refused, on the field to fix. */
interface Refusal {
	current?: string;
	next?: string;
}

/** Whether the subject can sign in with a password; one never proved does not count. */
async function hasPassword(ctx: AppContext): Promise<boolean> {
	let credential = await ctx.models.credentials.findBySubjectId(ctx.subject.id);
	return credential !== null && credential.verified_at !== null;
}

/**
 * What the page shows. A change just made is confirmed without the form, which is how a password
 * manager tells that the new password was accepted and saves it.
 */
async function readState(ctx: AppContext, refusal: Refusal): Promise<View.State> {
	let t = ctx.intl.t;
	let subject = ctx.subject;

	if (!(await hasPassword(ctx))) {
		return {
			kind: "none",
			title: t("changePassword.none.title"),
			description: t("changePassword.none.description"),
			submit: t("changePassword.none.submit"),
			email: subject.email_address,
		};
	}

	if (ctx.request.method === "GET" && ctx.url.searchParams.has(CHANGED_PARAM)) {
		return {
			kind: "changed",
			title: t("changePassword.changed.title"),
			description: t("changePassword.changed.description"),
			action: t("changePassword.changed.action"),
		};
	}

	return {
		kind: "form",
		email: subject.email_address,
		current: {
			label: t("changePassword.current"),
			showLabel: t("passwordField.show"),
			error: refusal.current ?? null,
		},
		next: newPasswordField(ctx, subject, refusal.next ?? null),
		submit: t("changePassword.submit"),
		forgot: t("password.forgot.link"),
	};
}

/** Renders the page; a refused change comes back at a 400 with its reason under the field. */
async function passwordPage(ctx: AppContext, refusal: Refusal = {}): Promise<Response> {
	let t = ctx.intl.t;
	let state = await readState(ctx, refusal);

	return await ctx.render(
		<AccountLayout
			assets={ctx.assets}
			{...await accountChrome(ctx, {
				current: "password",
				heading: t("changePassword.title"),
				description: state.kind === "form" ? t("changePassword.description") : undefined,
				documentTitle: t("changePassword.title"),
			})}
		>
			<AccountPasswordView state={state} />
		</AccountLayout>,
		{
			status: refusal.current || refusal.next ? 400 : 200,
			headers: { "Cache-Control": "private, no-store" },
		},
	);
}

/**
 * Ends every session but this one, and tells the apps that hold one. They are told first, because
 * who to tell is read from the sessions, and one that cannot be reached is only logged.
 *
 * @returns How many sessions ended, for the log line.
 */
async function signOutElsewhere(ctx: AppContext): Promise<number> {
	let subjectId = ctx.subject.id;
	await createOidcProvider(ctx.models).sendBackchannelLogoutTokens(
		subjectId,
		AUTH_SERVER_CLIENT_ID,
	);
	await ctx.models.subjects.endHeldSignIns(subjectId, Date.now());
	await ctx.models.agentConnections.deleteBySubjectId(subjectId);
	return await ctx.models.sessions.deleteOthersBySubjectId(subjectId, ctx.accountSession.id);
}

export default createController(routes.account.password, {
	middleware: [returnHere, requireSubject, subjectAccess, requireSecondStepWhenOn],
	actions: {
		/** GET /account/password — the form, or the way to a first password. */
		index: async (ctx) => await passwordPage(ctx),

		/**
		 * POST /account/password — checks the current password, then stores the new one. Guesses
		 * spend the same budget per account as the sign-in page's, so neither adds tries to the
		 * other.
		 */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let subject = ctx.subject;
			if (!(await hasPassword(ctx))) return await passwordPage(ctx);

			let form = await validate(ctx.formData, ChangePasswordSchema);
			if (isFailure(form)) {
				ctx.log.note("password_change.form_invalid");
				return await passwordPage(ctx, { current: ctx.intl.t("changePassword.errors.missing") });
			}

			let guessed = await spendRateLimit(
				ctx.limiters.login,
				`password:${subject.email_address.toLowerCase()}`,
			);
			if (guessed) return guessed;

			let verified = await createOidcProvider(ctx.models).verifyCredential(
				subject.email_address,
				form.data.currentPassword,
			);
			if (isFailure(verified) || verified.data !== subject.id) {
				ctx.log.note("password_change.current_refused");
				ctx.audit.person("password.refused", subject.id, { outcome: "refused" });
				return await passwordPage(ctx, { current: ctx.intl.t("changePassword.errors.current") });
			}

			let accepted = await checkNewPassword(form.data.password, [
				subject.email_address,
				subject.username,
			]);
			if (isFailure(accepted)) {
				ctx.log.set({ password: { refused: accepted.error.issue.reason } });
				ctx.log.note("password_change.new_refused");
				return await passwordPage(ctx, {
					next: passwordRefusalMessage(ctx, accepted.error.issue),
				});
			}

			let hash = unwrap(await password.hash(form.data.password));
			unwrap(await ctx.models.credentials.setVerifiedPassword(subject.id, hash, Date.now()));

			let revoked = await signOutElsewhere(ctx);
			rotateSession();

			let queued = await ctx.email.queue(emails.passwordChanged, {
				to: subject.email_address,
				props: {},
			});
			if (isFailure(queued)) {
				ctx.log.warn("password_change.notice_not_queued", { error: queued.error.message });
			}

			ctx.log.set({ sessions: { revoked } });
			ctx.log.note("password_change.completed");
			ctx.audit.person("password.changed", subject.id);

			return redirect(
				routes.account.password.index.href(null, { searchParams: { [CHANGED_PARAM]: "1" } }),
				{ status: redirect.Status.SeeOther },
			);
		},
	},
});
