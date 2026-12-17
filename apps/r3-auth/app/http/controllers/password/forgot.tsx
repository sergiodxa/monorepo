/**
 * `/password/forgot` — the unauthenticated page that asks which address needs a recovery
 * link, and the submission that produces one. It is the way back into an account whose
 * password is lost.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { getContext } from "remix/middleware/async-context";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { BotCheckRefusal } from "~/app/services/bot-check";

import { botCheckField } from "~/app/http/responses/bot-check";
import { getSignInHref } from "~/app/http/responses/sign-in-page";
import { ForgotPasswordSchema } from "~/app/http/validators/password";
import { checkForBot } from "~/app/services/bot-check";
import { getBrowserSession } from "~/app/services/browser-session";
import { DOCUMENT_LOAD } from "~/app/services/document-load";
import { requestPasswordReset } from "~/app/services/password-reset";
import { spendRateLimit } from "~/app/services/rate-limit";
import DocumentLayout from "~/resources/layouts/document";
import NoticeView from "~/resources/views/notice";
import ForgotPasswordView from "~/resources/views/password/forgot";
import routes from "~/routes/web";

/**
 * Renders the request form.
 *
 * @param value - What the address field starts with, so a refused submission keeps typing.
 * @param error - Why the previous submission was refused, already translated.
 * @param botRefusal - Why the check for bots held it back, when it did.
 */
function requestPage(
	ctx: AppContext,
	value: string,
	error: string | null,
	botRefusal: BotCheckRefusal | null = null,
): Response | Promise<Response> {
	let botCheck = botCheckField(ctx, "form", botRefusal);
	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={ctx.intl.t("password.forgot.documentTitle")}
			clientRuntime={botCheck !== null}
		>
			<ForgotPasswordView
				title={ctx.intl.t("password.forgot.title")}
				description={ctx.intl.t("password.forgot.description")}
				email={{
					label: ctx.intl.t("password.forgot.email.label"),
					placeholder: ctx.intl.t("password.forgot.email.placeholder"),
				}}
				value={value}
				botCheck={botCheck}
				submit={ctx.intl.t("password.forgot.submit")}
				back={{ label: ctx.intl.t("password.forgot.back"), href: getSignInHref() }}
				issues={error ? [{ message: error, path: ["email"] }] : []}
			/>
		</DocumentLayout>,
		{ status: error || botRefusal ? 400 : 200, headers: DOCUMENT_LOAD },
	);
}

/**
 * Renders the one page a well-formed submission ever produces: same view, same `200`, same
 * headers for a registered address, an unregistered one, and an address inside its cooldown.
 * Its links help a person who mistyped the address or remembers another way in.
 */
function sentPage(ctx: AppContext): Response | Promise<Response> {
	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={ctx.intl.t("password.sent.documentTitle")}
			clientRuntime={false}
		>
			<NoticeView
				title={ctx.intl.t("password.sent.title")}
				description={ctx.intl.t("password.sent.description")}
				action={null}
				links={[
					{
						label: ctx.intl.t("password.sent.otherAddress"),
						href: routes.password.forgot.index.href(),
					},
					{ label: ctx.intl.t("password.forgot.back"), href: getSignInHref() },
				]}
			/>
		</DocumentLayout>,
	);
}

/**
 * Whether the address is the one of the person signed in here, who gets the link from their
 * account with a button and no check: they proved it, and it is the only inbox they can reach.
 */
async function isOwnAddress(ctx: AppContext, address: string): Promise<boolean> {
	let session = await getBrowserSession(ctx);
	if (!session) return false;
	let subject = await ctx.models.subjects.findByEmailIgnoringCase(address);
	return subject?.id === session.subjectId;
}

/** The submitted address, so a refused submission re-renders with it rather than empty. */
function submittedAddress(formData: FormData): string {
	let value = formData.get("email");
	return typeof value === "string" ? value : "";
}

export default createController(routes.password.forgot, {
	actions: {
		/** GET /password/forgot — the empty request form. */
		index() {
			return requestPage(getContext(), "", null);
		},

		/**
		 * POST /password/forgot — issues a reset when the address exists and answers identically
		 * otherwise; {@link requestPasswordReset} returns nothing, so there is no outcome here to
		 * branch on. Its per-address cooldown bounds mail; the shared IP budget bounds callers.
		 */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let result = await validate(ctx.formData, ForgotPasswordSchema);
			if (isFailure(result)) {
				ctx.log.note("password_reset.form_invalid");
				return requestPage(
					ctx,
					submittedAddress(ctx.formData),
					ctx.intl.t("password.forgot.errors.invalid"),
				);
			}

			let botRefusal = (await isOwnAddress(ctx, result.data.email)) ? null : await checkForBot(ctx);
			if (botRefusal) {
				return requestPage(ctx, submittedAddress(ctx.formData), null, botRefusal);
			}

			await requestPasswordReset(ctx, result.data.email);

			return sentPage(ctx);
		},
	},
});
