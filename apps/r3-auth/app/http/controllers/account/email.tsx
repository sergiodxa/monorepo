/**
 * `/account/email` — moves the signed-in account to another address. A code mailed to the new
 * address makes the change, after a recent sign-in and the second step of whoever has it on.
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
import type { ProveAddressView as View } from "~/resources/views/account/prove-address";

import subjectAccess from "~/app/http/middleware/access";
import { requireRecentSignIn } from "~/app/http/middleware/require-recent-sign-in";
import { requireSecondStepWhenOn } from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { returnHere } from "~/app/http/middleware/return-here";
import { getEmailCode, rotateSession, unsetEmailCode } from "~/app/http/middleware/session";
import { EmailCodeVerifySchema, ProveAddressSchema } from "~/app/http/validators/email-code";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import { codeDigits, emailCodeRefusal } from "~/app/http/view-models/email-code";
import { changeEmail } from "~/app/services/email-change";
import {
	hasLiveEmailCode,
	normalizeEmailAddress,
	requestEmailCode,
	verifyEmailCode,
} from "~/app/services/email-code-sign-in";
import { spendRateLimit } from "~/app/services/rate-limit";
import AccountLayout from "~/resources/layouts/account";
import ProveAddressView from "~/resources/views/account/prove-address";
import routes from "~/routes/web";

/** Query parameter the redirect after a change carries: whether the old address was warned. */
const CHANGED_PARAM = "changed";

/** Whether a code sent to an address from this page still works. */
async function codeWorks(ctx: AppContext, address: string): Promise<boolean> {
	return await hasLiveEmailCode(ctx.models, address, "change-email", Date.now());
}

/** The form for an address, with what was typed and why it was refused. */
function addressStep(ctx: AppContext, value = "", error: string | null = null): View.State {
	let t = ctx.intl.t;
	return {
		kind: "address",
		current: { label: t("changeEmail.current"), value: ctx.subject.email_address },
		next: { label: t("changeEmail.next"), hint: t("changeEmail.hint"), value, error },
		submit: t("changeEmail.send"),
		cancel: t("changeEmail.cancel"),
	};
}

/** The form for the code sent to an address. */
function codeStep(ctx: AppContext, address: string, error: string | null = null): View.State {
	let t = ctx.intl.t;
	return {
		kind: "code",
		label: t("changeEmail.code.label"),
		hint: t("changeEmail.code.sent", { address }),
		digits: codeDigits(ctx),
		error,
		submit: t("changeEmail.code.submit"),
		restart: t("changeEmail.code.restart"),
	};
}

/** What opening the page shows: the change just made, the code on its way, or the first form. */
async function readState(ctx: AppContext): Promise<View.State> {
	let t = ctx.intl.t;
	let changed = ctx.url.searchParams.get(CHANGED_PARAM);
	if (changed) {
		return {
			kind: "changed",
			title: t("changeEmail.changed.title", { address: ctx.subject.email_address }),
			description: t(
				changed === "warned" ? "changeEmail.changed.warned" : "changeEmail.changed.quiet",
			),
			action: t("changeEmail.changed.action"),
		};
	}

	let pending = getEmailCode("change-email");
	if (pending && (await codeWorks(ctx, pending.address))) return codeStep(ctx, pending.address);
	return addressStep(ctx);
}

/** Renders a state; one that carries a refusal answers a 400. */
async function emailPage(ctx: AppContext, state: View.State): Promise<Response> {
	let t = ctx.intl.t;
	let refused =
		(state.kind === "address" && state.next.error !== null) ||
		(state.kind === "code" && state.error !== null);

	return await ctx.render(
		<AccountLayout
			assets={ctx.assets}
			{...await accountChrome(ctx, {
				current: "profile",
				heading: t("changeEmail.title"),
				description: state.kind === "changed" ? undefined : t("changeEmail.description"),
				documentTitle: t("changeEmail.title"),
				parent: { label: t("profile.title"), href: routes.account.profile.href() },
			})}
		>
			<ProveAddressView action={routes.account.email.action.href()} state={state} />
		</AccountLayout>,
		{ status: refused ? 400 : 200, headers: { "Cache-Control": "private, no-store" } },
	);
}

/** Sends the browser back to the page, so a refresh re-runs the GET. */
function backToPage(changed?: "warned" | "quiet"): Response {
	return redirect(
		routes.account.email.index.href(null, {
			searchParams: changed ? { [CHANGED_PARAM]: changed } : {},
		}),
		{ status: redirect.Status.SeeOther },
	);
}

/**
 * Mails a code to a typed address. Whether another account has it is said only after the code
 * proved the inbox, so the form never tells who has an account.
 */
async function sendCode(ctx: AppContext, typed: string): Promise<Response> {
	let t = ctx.intl.t;
	if (isFailure(parseEmailAddress(typed.trim()))) {
		return await emailPage(ctx, addressStep(ctx, typed, t("changeEmail.errors.invalid")));
	}

	let address = normalizeEmailAddress(typed);
	if (address === normalizeEmailAddress(ctx.subject.email_address)) {
		return await emailPage(ctx, addressStep(ctx, typed, t("changeEmail.errors.same")));
	}

	await requestEmailCode(ctx, address, "change-email");
	if (await codeWorks(ctx, address)) return backToPage();
	return await emailPage(ctx, addressStep(ctx, typed, t("changeEmail.errors.limited")));
}

/** Checks the typed code and moves the account to the address it was sent to. */
async function finishChange(ctx: AppContext, typed: string): Promise<Response> {
	let t = ctx.intl.t;
	let pending = getEmailCode("change-email");
	if (!pending) return backToPage();
	let { address } = pending;

	let form = await validate({ code: typed }, EmailCodeVerifySchema);
	if (isFailure(form)) {
		return await emailPage(ctx, codeStep(ctx, address, t("authorize.errors.codeFormat")));
	}

	let verified = await verifyEmailCode(ctx.models, pending, form.data.code, Date.now());
	if (isFailure(verified)) {
		ctx.log.note("email_change.code_refused", { reason: verified.error.reason });
		ctx.audit.person("code.refused", ctx.subject.id, { outcome: "refused" });
		let why = emailCodeRefusal(ctx, verified.error);
		return await emailPage(
			ctx,
			verified.error.reason === "invalid"
				? codeStep(ctx, address, why)
				: addressStep(ctx, address, why),
		);
	}

	unsetEmailCode();
	let outcome = await changeEmail(ctx, {
		subject: ctx.subject,
		address,
		provedAt: ctx.accountSession.authenticated_at ?? ctx.accountSession.created_at,
	});
	if (outcome.kind === "taken") {
		ctx.log.note("email_change.address_taken");
		return await emailPage(ctx, addressStep(ctx, address, t("changeEmail.errors.taken")));
	}

	rotateSession();
	ctx.log.note("email_change.completed", { warned: outcome.warned });
	ctx.audit.person("email.changed", ctx.subject.id);
	return backToPage(outcome.warned ? "warned" : "quiet");
}

export default createController(routes.account.email, {
	middleware: [
		returnHere,
		requireSubject,
		subjectAccess,
		requireRecentSignIn,
		requireSecondStepWhenOn,
	],
	actions: {
		/** GET /account/email — the form, the code's field, or the change just made. */
		index: async (ctx) => await emailPage(ctx, await readState(ctx)),

		/** POST /account/email — sends a code, checks it, or starts over with another address. */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let form = await validate(ctx.formData, ProveAddressSchema);
			if (isFailure(form)) return backToPage();

			switch (form.data.intent) {
				case "send":
					return await sendCode(ctx, form.data.email);
				case "verify":
					return await finishChange(ctx, form.data.code);
				case "restart":
					unsetEmailCode();
					return backToPage();
			}
		},
	},
});
