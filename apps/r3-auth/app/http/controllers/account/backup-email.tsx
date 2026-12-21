/**
 * `/account/backup-email` — the address that gets the signed-in person back in. Adding one takes
 * a code sent to it, and every change asks for what changing the main address does, since a
 * backup is a way into the account too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseEmailAddress } from "@sdxc/email-address";
import { redirect } from "@sdxc/http/response";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { SelectBackupEmail } from "~/database/schema";
import type { ProveAddressView as ProveView } from "~/resources/views/account/prove-address";

import subjectAccess from "~/app/http/middleware/access";
import { requireRecentSignIn } from "~/app/http/middleware/require-recent-sign-in";
import { requireSecondStepWhenOn } from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { returnHere } from "~/app/http/middleware/return-here";
import { getEmailCode, unsetEmailCode } from "~/app/http/middleware/session";
import { BackupEmailSchema, EmailCodeVerifySchema } from "~/app/http/validators/email-code";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import { codeDigits, emailCodeRefusal } from "~/app/http/view-models/email-code";
import { formatMoment } from "~/app/http/view-models/two-step";
import { isRecovering } from "~/app/models/backup-emails";
import { addBackupEmail, removeBackupEmail } from "~/app/services/account-recovery";
import {
	hasLiveEmailCode,
	normalizeEmailAddress,
	requestEmailCode,
	verifyEmailCode,
} from "~/app/services/email-code-sign-in";
import { spendRateLimit } from "~/app/services/rate-limit";
import AccountLayout from "~/resources/layouts/account";
import BackupEmailView from "~/resources/views/account/backup-email";
import ProveAddressView from "~/resources/views/account/prove-address";
import routes from "~/routes/web";

/** Whether a code sent to an address from this page still works. */
async function codeWorks(ctx: AppContext, address: string): Promise<boolean> {
	return await hasLiveEmailCode(ctx.models, address, "backup-email", Date.now());
}

/** The form for an address, with what was typed and why it was refused. */
function addressStep(ctx: AppContext, value = "", error: string | null = null): ProveView.State {
	let t = ctx.intl.t;
	return {
		kind: "address",
		current: null,
		next: { label: t("backupEmail.next"), hint: t("backupEmail.hint"), value, error },
		submit: t("backupEmail.send"),
		cancel: t("backupEmail.cancel"),
	};
}

/** The form for the code sent to an address. */
function codeStep(ctx: AppContext, address: string, error: string | null = null): ProveView.State {
	let t = ctx.intl.t;
	return {
		kind: "code",
		label: t("backupEmail.code.label"),
		hint: t("backupEmail.code.sent", { address }),
		digits: codeDigits(ctx),
		error,
		submit: t("backupEmail.code.submit"),
		restart: t("backupEmail.code.restart"),
	};
}

/** The address the account has, with the recovery someone started with it. */
function currentView(ctx: AppContext, backup: SelectBackupEmail) {
	let t = ctx.intl.t;
	let now = Date.now();
	let notice: string | null = null;
	if (isRecovering(backup, now)) {
		notice =
			backup.opens_at > now
				? t("backupEmail.recovering.waiting", { date: formatMoment(backup.opens_at, ctx.locale) })
				: t("backupEmail.recovering.open");
	}

	return (
		<BackupEmailView
			address={backup.address}
			recovery={notice}
			labels={{
				help: t("backupEmail.set.help"),
				remove: t("backupEmail.set.remove"),
				removeName: t("backupEmail.set.removeName"),
				stop: t("backupEmail.recovering.stop"),
			}}
		/>
	);
}

/** What the page shows: the address there is, or the step of adding one. */
async function backupPage(ctx: AppContext, refused?: ProveView.State): Promise<Response> {
	let t = ctx.intl.t;
	let backup = refused ? null : await ctx.models.backupEmails.findBySubjectId(ctx.subject.id);
	let pending = getEmailCode("backup-email");
	let state = refused ?? addressStep(ctx);
	if (!refused && !backup && pending && (await codeWorks(ctx, pending.address))) {
		state = codeStep(ctx, pending.address);
	}

	return await ctx.render(
		<AccountLayout
			assets={ctx.assets}
			{...await accountChrome(ctx, {
				current: "profile",
				heading: t("backupEmail.title"),
				description: t("backupEmail.description"),
				documentTitle: t("backupEmail.title"),
				parent: { label: t("profile.title"), href: routes.account.profile.href() },
			})}
		>
			{backup ? (
				currentView(ctx, backup)
			) : (
				<ProveAddressView action={routes.account.backupEmail.action.href()} state={state} />
			)}
		</AccountLayout>,
		{ status: refused ? 400 : 200, headers: { "Cache-Control": "private, no-store" } },
	);
}

/** Sends the browser back to the page, so a refresh re-runs the GET. */
function backToPage(): Response {
	return redirect(routes.account.backupEmail.index.href(), { status: redirect.Status.SeeOther });
}

/** Mails a code to a typed address, saying nothing yet about whose it may be. */
async function sendCode(ctx: AppContext, typed: string): Promise<Response> {
	let t = ctx.intl.t;
	if (isFailure(parseEmailAddress(typed.trim()))) {
		return await backupPage(ctx, addressStep(ctx, typed, t("changeEmail.errors.invalid")));
	}

	let address = normalizeEmailAddress(typed);
	if (address === normalizeEmailAddress(ctx.subject.email_address)) {
		return await backupPage(ctx, addressStep(ctx, typed, t("backupEmail.errors.same")));
	}

	await requestEmailCode(ctx, address, "backup-email");
	if (await codeWorks(ctx, address)) return backToPage();
	return await backupPage(ctx, addressStep(ctx, typed, t("changeEmail.errors.limited")));
}

/** Checks the typed code and keeps the address it was sent to. */
async function finishAdding(ctx: AppContext, typed: string): Promise<Response> {
	let t = ctx.intl.t;
	let pending = getEmailCode("backup-email");
	if (!pending) return backToPage();
	let { address } = pending;

	let form = await validate({ code: typed }, EmailCodeVerifySchema);
	if (isFailure(form)) {
		return await backupPage(ctx, codeStep(ctx, address, t("authorize.errors.codeFormat")));
	}

	let verified = await verifyEmailCode(ctx.models, pending, form.data.code, Date.now());
	if (isFailure(verified)) {
		ctx.log.note("backup_email.code_refused", { reason: verified.error.reason });
		ctx.audit.person("code.refused", ctx.subject.id, { outcome: "refused" });
		let why = emailCodeRefusal(ctx, verified.error);
		return await backupPage(
			ctx,
			verified.error.reason === "invalid"
				? codeStep(ctx, address, why)
				: addressStep(ctx, address, why),
		);
	}

	unsetEmailCode();
	if (await addBackupEmail(ctx, address)) return backToPage();
	ctx.log.note("backup_email.address_taken");
	return await backupPage(ctx, addressStep(ctx, address, t("backupEmail.errors.taken")));
}

/** Ends the recovery under way, for an owner who found it here instead of in their inbox. */
async function stopRecovery(ctx: AppContext): Promise<void> {
	let backup = await ctx.models.backupEmails.findBySubjectId(ctx.subject.id);
	if (!backup || !isRecovering(backup, Date.now())) return;
	if (!(await ctx.models.backupEmails.stopRecovery(backup))) return;
	ctx.log.note("recovery.stopped");
	ctx.audit.person("recovery.stopped", ctx.subject.id);
}

export default createController(routes.account.backupEmail, {
	middleware: [
		returnHere,
		requireSubject,
		subjectAccess,
		requireRecentSignIn,
		requireSecondStepWhenOn,
	],
	actions: {
		/** GET /account/backup-email — the address there is, or the step of adding one. */
		index: async (ctx) => await backupPage(ctx),

		/** POST /account/backup-email — adds an address in two steps, removes it or stops a recovery. */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let form = await validate(ctx.formData, BackupEmailSchema);
			if (isFailure(form)) return backToPage();

			switch (form.data.intent) {
				case "send":
					return await sendCode(ctx, form.data.email);
				case "verify":
					return await finishAdding(ctx, form.data.code);
				case "restart":
					unsetEmailCode();
					return backToPage();
				case "remove":
					await removeBackupEmail(ctx);
					return backToPage();
				case "stop":
					await stopRecovery(ctx);
					return backToPage();
			}
		},
	},
});
