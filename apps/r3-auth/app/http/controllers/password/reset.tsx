/**
 * `/password/reset` — the page a recovery link opens and the submission that spends it. `GET`
 * checks the token is still live; `POST` consumes it, replaces the hash, and ends every
 * session on the account, the resetting browser's own cookie included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form } from "@sdxc/ui";

import { password } from "@sdxc/crypto";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import emails from "~/app/emails";
import { unsetTokens } from "~/app/http/middleware/session";
import { ResetPasswordSchema, ResetTokenQuerySchema } from "~/app/http/validators/password";
import { createOidcProvider } from "~/app/models/oidc-storage";
import {
	checkNewPassword,
	PASSWORD_MIN_LENGTH,
	passwordRefusalMessage,
} from "~/app/services/password-policy";
import { consumePasswordResetToken, peekPasswordResetToken } from "~/app/services/password-reset";
import { spendRateLimit } from "~/app/services/rate-limit";
import DocumentLayout from "~/resources/layouts/document";
import NoticeView from "~/resources/views/notice";
import ResetPasswordView from "~/resources/views/password/reset";
import routes from "~/routes/web";

/**
 * Headers every page carrying a token in its URL is served with: `no-referrer` keeps the token
 * out of the `Referer` of anything the page loads or links to, and `no-store` keeps the page
 * out of shared caches and out of a back-button re-render once the token has been spent.
 */
const TOKEN_PAGE_HEADERS: HeadersInit = {
	"Referrer-Policy": "no-referrer",
	"Cache-Control": "no-store",
	Pragma: "no-cache",
};

/**
 * Renders the new-password form for a token that was live a moment ago.
 *
 * @param token - The token the form will spend, carried as a hidden field.
 * @param issues - Why the previous submission was refused, each on the field to fix.
 */
function resetPage(
	ctx: AppContext,
	token: string,
	issues: Form.Issue[] = [],
): Response | Promise<Response> {
	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={ctx.intl.t("password.reset.documentTitle")}>
			<ResetPasswordView
				title={ctx.intl.t("password.reset.title")}
				description={ctx.intl.t("password.reset.description")}
				token={token}
				password={{
					label: ctx.intl.t("password.reset.password.label"),
					description: ctx.intl.t("password.policy.tooShort", { minLength: PASSWORD_MIN_LENGTH }),
				}}
				confirmation={{ label: ctx.intl.t("password.reset.confirmation.label") }}
				minLength={PASSWORD_MIN_LENGTH}
				show={ctx.intl.t("passwordField.show")}
				submit={ctx.intl.t("password.reset.submit")}
				issues={issues}
			/>
		</DocumentLayout>,
		{ status: issues.length > 0 ? 400 : 200, headers: TOKEN_PAGE_HEADERS },
	);
}

/**
 * The page for a link that cannot be used: expired, already spent, malformed, or issued for a
 * subject that no longer exists. One page and one `400` for all four, so a token's holder
 * learns only that it is unusable; the next step, asking for a new link, is the same anyway.
 */
function invalidPage(ctx: AppContext): Response | Promise<Response> {
	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={ctx.intl.t("password.invalid.documentTitle")}
			clientRuntime={false}
		>
			<NoticeView
				title={ctx.intl.t("password.invalid.title")}
				description={ctx.intl.t("password.invalid.description")}
				action={{
					label: ctx.intl.t("password.invalid.action"),
					href: routes.password.forgot.index.href(),
				}}
			/>
		</DocumentLayout>,
		{ status: 400, headers: TOKEN_PAGE_HEADERS },
	);
}

/** The page a completed reset ends on, offering the way back to signing in. */
function donePage(ctx: AppContext): Response | Promise<Response> {
	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={ctx.intl.t("password.done.documentTitle")}
			clientRuntime={false}
		>
			<NoticeView
				title={ctx.intl.t("password.done.title")}
				description={ctx.intl.t("password.done.description")}
				action={{
					label: ctx.intl.t("password.done.action"),
					href: routes.authorize.href(),
				}}
			/>
		</DocumentLayout>,
		{ headers: TOKEN_PAGE_HEADERS },
	);
}

/**
 * Ends every session the subject has, and tells the relying parties that hold one. The
 * notification runs first because it is derived from the session rows; its failure is only
 * logged, so the refresh tokens are destroyed even when a relying party is unreachable.
 *
 * @returns How many sessions were revoked, for the log line.
 */
async function revokeSessions(ctx: AppContext, subjectId: string) {
	try {
		await createOidcProvider(ctx.models).sendBackchannelLogoutTokens(subjectId);
	} catch (error) {
		ctx.log.warn("password_reset.backchannel_failed", {
			subject_id: subjectId,
			error: error instanceof Error ? error.message : "Unknown error",
		});
	}

	await ctx.models.subjects.endHeldSignIns(subjectId, Date.now());
	await ctx.models.agentConnections.deleteBySubjectId(subjectId);
	return await ctx.models.sessions.deleteBySubjectId(subjectId);
}

/** The token a refused submission should be re-offered with, or `null` when it sent none. */
function submittedToken(formData: FormData): string | null {
	let value = formData.get("token");
	return typeof value === "string" && value.length > 0 ? value : null;
}

export default createController(routes.password.reset, {
	actions: {
		/**
		 * GET /password/reset — the form when the link is still live, the "unusable link" page
		 * otherwise; the token survives a read, so reloading is safe. The shape check runs first, so
		 * only a plausible token spends from the IP budget sign-in shares.
		 */
		index: async (ctx) => {
			let query = await validate(ctx.url.searchParams, ResetTokenQuerySchema);
			if (isFailure(query)) {
				ctx.log.note("password_reset.link_malformed");
				return invalidPage(ctx);
			}

			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let subjectId = await peekPasswordResetToken(query.data.token);
			if (!subjectId) {
				ctx.log.note("password_reset.link_unusable");
				return invalidPage(ctx);
			}

			return resetPage(ctx, query.data.token);
		},

		/**
		 * POST /password/reset — spends the link, writes the new hash, revokes every session, and
		 * notifies the subject. The password policy runs against a live link before spending it,
		 * so a refused password leaves the link usable for the next attempt.
		 */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let result = await validate(ctx.formData, ResetPasswordSchema);
			if (isFailure(result)) {
				let token = submittedToken(ctx.formData);
				if (!token) {
					ctx.log.note("password_reset.submission_malformed");
					return invalidPage(ctx);
				}

				ctx.log.note("password_reset.submission_invalid");
				return resetPage(ctx, token, [
					{ message: ctx.intl.t("password.reset.errors.invalid"), path: ["password"] },
				]);
			}

			if (result.data.password !== result.data.passwordConfirmation) {
				ctx.log.note("password_reset.confirmation_mismatch");
				return resetPage(ctx, result.data.token, [
					{
						message: ctx.intl.t("password.reset.errors.mismatch"),
						path: ["passwordConfirmation"],
					},
				]);
			}

			let pendingSubjectId = await peekPasswordResetToken(result.data.token);
			if (!pendingSubjectId) {
				ctx.log.note("password_reset.token_unusable");
				return invalidPage(ctx);
			}

			ctx.log.set({ subject: { id: pendingSubjectId } });

			let subject = await ctx.models.subjects.find(pendingSubjectId);
			if (!subject) {
				ctx.log.note("password_reset.subject_missing");
				return invalidPage(ctx);
			}

			let accepted = await checkNewPassword(result.data.password, [
				subject.email_address,
				subject.username,
			]);
			if (isFailure(accepted)) {
				ctx.log.set({ password: { refused: accepted.error.issue.reason } });
				ctx.log.note("password_reset.password_refused");
				return resetPage(ctx, result.data.token, [
					{ message: passwordRefusalMessage(ctx, accepted.error.issue), path: ["password"] },
				]);
			}

			let subjectId = await consumePasswordResetToken(result.data.token);
			if (subjectId !== subject.id) {
				ctx.log.note("password_reset.token_unusable");
				return invalidPage(ctx);
			}

			let hash = await password.hash(result.data.password);
			if (isFailure(hash)) {
				ctx.log.fail(hash.error);
				return ctx.render(
					<DocumentLayout
						assets={ctx.assets}
						title={ctx.intl.t("password.invalid.documentTitle")}
						clientRuntime={false}
					>
						<NoticeView
							title={ctx.intl.t("password.reset.errors.failedTitle")}
							description={ctx.intl.t("password.reset.errors.failed")}
							action={{
								label: ctx.intl.t("password.invalid.action"),
								href: routes.password.forgot.index.href(),
							}}
						/>
					</DocumentLayout>,
					{ status: 500, headers: TOKEN_PAGE_HEADERS },
				);
			}

			unwrap(await ctx.models.credentials.setVerifiedPassword(subjectId, hash.data, Date.now()));

			let revoked = await revokeSessions(ctx, subjectId);

			unsetTokens();

			let queued = await ctx.email.queue(emails.passwordChanged, {
				to: subject.email_address,
				props: {},
			});
			if (isFailure(queued)) {
				ctx.log.warn("password_reset.notice_not_queued", { error: queued.error.message });
			}

			ctx.log.set({ sessions: { revoked } });
			ctx.log.note("password_reset.completed");
			ctx.audit.person("password.reset", subjectId);

			return donePage(ctx);
		},
	},
});
