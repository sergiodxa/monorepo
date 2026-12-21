/**
 * `/recover` — gets someone back into an account whose address they can no longer read, with its
 * backup address. A code proves it; the first one starts the wait, and one after it finishes.
 * Whether any account has the address is said only to whoever reads its inbox.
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
import type { RecoveryOutcome } from "~/app/services/account-recovery";
import type { BotCheckRefusal } from "~/app/services/bot-check";
import type { RecoverView as View } from "~/resources/views/recover";

import { getEmailCode, unsetEmailCode } from "~/app/http/middleware/session";
import { botCheckField } from "~/app/http/responses/bot-check";
import { FROM_SIGN_IN_PARAM } from "~/app/http/responses/reserved-address";
import { getSignInHref } from "~/app/http/responses/sign-in-page";
import { EmailCodeVerifySchema, ProveAddressSchema } from "~/app/http/validators/email-code";
import { codeDigits, emailCodeRefusal } from "~/app/http/view-models/email-code";
import { formatDay, formatMoment } from "~/app/http/view-models/two-step";
import { recoverAccount } from "~/app/services/account-recovery";
import { checkForBot } from "~/app/services/bot-check";
import { DOCUMENT_LOAD } from "~/app/services/document-load";
import {
	hasLiveEmailCode,
	normalizeEmailAddress,
	requestEmailCode,
	verifyEmailCode,
} from "~/app/services/email-code-sign-in";
import { spendRateLimit } from "~/app/services/rate-limit";
import DocumentLayout from "~/resources/layouts/document";
import NoticeView from "~/resources/views/notice";
import RecoverView from "~/resources/views/recover";
import routes from "~/routes/web";

/** Nothing here is for a cache: each answer is about one browser's code. */
const PAGE_HEADERS: Record<string, string> = { "Cache-Control": "no-store" };

/** Whether a code sent to an address from this page still works. */
async function codeWorks(ctx: AppContext, address: string): Promise<boolean> {
	return await hasLiveEmailCode(ctx.models, address, "recover-account", Date.now());
}

/** The form for the backup address, with what was typed and why it or its sender was refused. */
function addressStep(
	ctx: AppContext,
	value = "",
	error: string | null = null,
	botRefusal: BotCheckRefusal | null = null,
): View.Props {
	let t = ctx.intl.t;
	let fromSignIn = ctx.url.searchParams.has(FROM_SIGN_IN_PARAM);
	return {
		title: t("recover.title"),
		description: t(fromSignIn ? "recover.fromSignIn" : "recover.description"),
		back: { label: t("recover.back"), href: getSignInHref() },
		state: {
			kind: "address",
			label: t("recover.address.label"),
			placeholder: t("recover.address.placeholder"),
			value,
			error,
			botCheck: botCheckField(ctx, "form", botRefusal),
			submit: t("recover.send"),
		},
	};
}

/** The form for the code sent to an address. */
function codeStep(ctx: AppContext, address: string, error: string | null = null): View.Props {
	let t = ctx.intl.t;
	return {
		title: t("recover.code.title"),
		description: t("recover.code.description", { address }),
		back: { label: t("recover.back"), href: getSignInHref() },
		state: {
			kind: "code",
			label: t("recover.code.label"),
			digits: codeDigits(ctx),
			error,
			submit: t("recover.code.submit"),
			restart: t("recover.code.restart"),
		},
	};
}

/** What is left to do while a recovery waits. */
function waitingStep(ctx: AppContext, opensAt: number): View.Props {
	let t = ctx.intl.t;
	return {
		title: t("recover.waiting.title", { day: formatDay(opensAt, ctx.locale) }),
		description: t("recover.waiting.description"),
		back: { label: t("recover.waiting.action"), href: getSignInHref() },
		state: {
			kind: "waiting",
			confirmed: t("recover.waiting.confirmed"),
			wait: t("recover.waiting.wait", { date: formatMoment(opensAt, ctx.locale) }),
			stop: t("recover.waiting.stop"),
			again: t("recover.waiting.again"),
			confirm: t("recover.waiting.confirm"),
		},
	};
}

/** Renders a step; one that carries a refusal answers a 400. */
async function stepPage(ctx: AppContext, step: View.Props): Promise<Response> {
	let { state } = step;
	let refused =
		(state.kind !== "waiting" && state.error !== null) ||
		(state.kind === "address" && Boolean(state.botCheck?.error));
	return await ctx.render(
		<DocumentLayout assets={ctx.assets} title={ctx.intl.t("recover.title")}>
			<RecoverView {...step} />
		</DocumentLayout>,
		{ status: refused ? 400 : 200, headers: { ...PAGE_HEADERS, ...DOCUMENT_LOAD } },
	);
}

/** Says what proving the address led to. */
async function outcomePage(ctx: AppContext, outcome: RecoveryOutcome): Promise<Response> {
	if (outcome.kind === "waiting") return await stepPage(ctx, waitingStep(ctx, outcome.opensAt));

	let t = ctx.intl.t;
	let recovered = outcome.kind === "recovered";
	return await ctx.render(
		<DocumentLayout assets={ctx.assets} title={t("recover.title")} clientRuntime={false}>
			<NoticeView
				title={t(recovered ? "recover.done.title" : "recover.none.title")}
				description={
					outcome.kind === "recovered"
						? t("recover.done.description", { address: outcome.address })
						: t("recover.none.description")
				}
				action={
					recovered
						? { label: t("recover.done.action"), href: getSignInHref() }
						: { label: t("recover.none.action"), href: routes.recover.index.href() }
				}
				links={recovered ? [] : [{ label: t("recover.back"), href: getSignInHref() }]}
			/>
		</DocumentLayout>,
		{ headers: PAGE_HEADERS },
	);
}

/** Sends the browser back to the page, so a refresh re-runs the GET. */
function backToPage(): Response {
	return redirect(routes.recover.index.href(), { status: redirect.Status.SeeOther });
}

/** Mails a code to a typed address, the same whether or not it is anyone's backup. */
async function sendCode(ctx: AppContext, typed: string): Promise<Response> {
	let t = ctx.intl.t;
	if (isFailure(parseEmailAddress(typed.trim()))) {
		return await stepPage(ctx, addressStep(ctx, typed, t("changeEmail.errors.invalid")));
	}

	let botRefusal = await checkForBot(ctx);
	if (botRefusal) return await stepPage(ctx, addressStep(ctx, typed, null, botRefusal));

	let address = normalizeEmailAddress(typed);
	await requestEmailCode(ctx, address, "recover-account");
	if (await codeWorks(ctx, address)) return backToPage();
	return await stepPage(ctx, addressStep(ctx, typed, t("changeEmail.errors.limited")));
}

/** Checks the typed code and takes the recovery one step on. */
async function proveAddress(ctx: AppContext, typed: string): Promise<Response> {
	let pending = getEmailCode("recover-account");
	if (!pending) return backToPage();
	let { address } = pending;

	let form = await validate({ code: typed }, EmailCodeVerifySchema);
	if (isFailure(form)) {
		return await stepPage(ctx, codeStep(ctx, address, ctx.intl.t("authorize.errors.codeFormat")));
	}

	let verified = await verifyEmailCode(ctx.models, pending, form.data.code, Date.now());
	if (isFailure(verified)) {
		ctx.log.note("recovery.code_refused", { reason: verified.error.reason });
		ctx.audit.stranger("code.refused", { outcome: "refused" });
		let why = emailCodeRefusal(ctx, verified.error);
		return await stepPage(
			ctx,
			verified.error.reason === "invalid"
				? codeStep(ctx, address, why)
				: addressStep(ctx, address, why),
		);
	}

	unsetEmailCode();
	return await outcomePage(ctx, await recoverAccount(ctx, address));
}

export default createController(routes.recover, {
	actions: {
		/** GET /recover — the form for the backup address, or for the code on its way. */
		index: async (ctx) => {
			let pending = getEmailCode("recover-account");
			return await stepPage(
				ctx,
				pending && (await codeWorks(ctx, pending.address))
					? codeStep(ctx, pending.address)
					: addressStep(ctx),
			);
		},

		/** POST /recover — sends a code, checks it, or starts over with another address. */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let form = await validate(ctx.formData, ProveAddressSchema);
			if (isFailure(form)) return backToPage();

			switch (form.data.intent) {
				case "send":
					return await sendCode(ctx, form.data.email);
				case "verify":
					return await proveAddress(ctx, form.data.code);
				case "restart":
					unsetEmailCode();
					return backToPage();
			}
		},
	},
});
