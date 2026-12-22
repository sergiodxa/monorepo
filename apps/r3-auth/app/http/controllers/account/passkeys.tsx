/**
 * `/account/passkeys` — the signed-in subject's passkeys: listing them with a fresh
 * enrolment challenge, enrolling the credential the browser created, and renaming or
 * removing one. Every write is scoped to the signed-in subject's own passkeys.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { formatParts } from "@sdxc/dates";
import { redirect } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { Passkey } from "~/app/models/passkeys";
import type { PasskeyRefusal } from "~/app/services/passkeys";
import type { RefusedRename } from "~/resources/views/account/passkeys";

import emails from "~/app/emails";
import subjectAccess from "~/app/http/middleware/access";
import { requireSecondStepWhenOn } from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { returnHere } from "~/app/http/middleware/return-here";
import { PasskeysIntentSchema } from "~/app/http/validators/account";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import { acceptedPasskeys } from "~/app/http/view-models/passkey-signal";
import { typedValue } from "~/app/http/view-models/typed-value";
import { enrolPasskey, issuePasskeyEnrolment } from "~/app/services/passkeys";
import PasskeyEnrol from "~/resources/components/passkey-enrol";
import PasskeyNotice from "~/resources/components/passkey-notice";
import PasskeySignal from "~/resources/components/passkey-signal";
import AccountLayout from "~/resources/layouts/account";
import PasskeysView from "~/resources/views/account/passkeys";
import routes from "~/routes/web";

/** The page lists one person's devices, so it stays private to their browser. */
const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

/** An instant formatted as a short date in the reader's language. */
function formatDate(epochMs: number, locale: string): string {
	return formatParts(new Date(epochMs), {
		locale,
		timeZone: "UTC",
		year: "numeric",
		month: "short",
		day: "numeric",
	})
		.map((part) => part.value)
		.join("");
}

/** What was just refused: adding a passkey, or a new name for one. */
interface Refusal {
	enrol?: string;
	rename?: RefusedRename;
}

/** What a form that did not validate was trying to do, with what it typed. */
function readRefusal(ctx: AppContext): Refusal {
	if (ctx.formData.get("intent") !== "rename")
		return { enrol: ctx.intl.t("passkeys.errors.rejected") };
	return {
		rename: {
			passkeyId: typedValue(ctx.formData, "passkeyId"),
			name: typedValue(ctx.formData, "name"),
			message: ctx.intl.t("passkeys.errors.invalid"),
		},
	};
}

/** The sentence the page shows for a refused enrolment. */
function refusalMessage(ctx: AppContext, reason: PasskeyRefusal): string {
	switch (reason) {
		case "challenge":
			return ctx.intl.t("passkeys.errors.challenge");
		case "duplicate":
			return ctx.intl.t("passkeys.errors.duplicate");
		case "rejected":
		case "unknown":
		case "suspended":
			return ctx.intl.t("passkeys.errors.rejected");
	}
}

/**
 * Renders the list with a fresh enrolment challenge, so every view of the page can enrol
 * once. A refused submission re-renders at a 400, with why above the list, or in the dialog of the
 * name that was refused.
 */
async function passkeysPage(ctx: AppContext, refusal: Refusal = {}): Promise<Response> {
	let subject = ctx.subject;
	let passkeys: Passkey[] = await ctx.models.passkeys.listBySubject(subject.id);
	let enrolOptions = issuePasskeyEnrolment(ctx, subject, passkeys);
	let t = ctx.intl.t;
	let enrol = (
		<PasskeyEnrol
			action={routes.account.passkeys.action.href()}
			options={enrolOptions}
			label={t("passkeys.enrol.label")}
			unsupported={t("passkeys.enrol.unsupported")}
			failed={t("passkeys.enrol.failed")}
		/>
	);

	return await ctx.render(
		<AccountLayout
			assets={ctx.assets}
			{...await accountChrome(ctx, {
				current: "passkeys",
				heading: t("passkeys.title"),
				description: t("passkeys.description"),
				documentTitle: t("passkeys.title"),
			})}
			actions={passkeys.length > 0 && enrol}
		>
			<PasskeySignal message={acceptedPasskeys(ctx, subject, passkeys)} />
			<PasskeyNotice error={refusal.enrol ?? null} />
			<PasskeysView
				empty={{
					title: t("passkeys.empty.title"),
					description: t("passkeys.empty.description"),
				}}
				refusedRename={refusal.rename ?? null}
				labels={{
					suspended: t("passkeys.suspended"),
					rename: {
						action: t("passkeys.rename.action"),
						title: t("passkeys.rename.title"),
						field: t("passkeys.rename.field"),
						submit: t("passkeys.rename.submit"),
					},
					remove: {
						action: t("passkeys.remove.action"),
						title: t("passkeys.remove.title"),
						submit: t("passkeys.remove.submit"),
					},
					cancel: t("passkeys.cancel"),
				}}
				passkeys={passkeys.map((passkey) => ({
					id: passkey.id,
					name: passkey.name,
					addedOn: t("passkeys.addedOn", { date: formatDate(passkey.created_at, ctx.locale) }),
					lastUsed:
						passkey.last_used_at === null
							? t("passkeys.neverUsed")
							: t("passkeys.lastUsedOn", { date: formatDate(passkey.last_used_at, ctx.locale) }),
					suspended: passkey.suspended_at !== null,
					removeDescription: t("passkeys.remove.description", { name: passkey.name }),
				}))}
			>
				{enrol}
			</PasskeysView>
		</AccountLayout>,
		{ status: refusal.enrol || refusal.rename ? 400 : 200, headers: PRIVATE_HEADERS },
	);
}

/** Sends the browser back to the list, so a refresh re-runs the GET. */
function backToList(): Response {
	return redirect(routes.account.passkeys.index.href(), { status: redirect.Status.SeeOther });
}

export default createController(routes.account.passkeys, {
	middleware: [returnHere, requireSubject, subjectAccess, requireSecondStepWhenOn],
	actions: {
		/** GET /account/passkeys — lists the subject's passkeys and offers to add one. */
		index: async (ctx) => {
			return await passkeysPage(ctx);
		},

		/**
		 * POST /account/passkeys — enrols, renames or removes one passkey, by `intent`. A
		 * rename or removal naming another subject's passkey changes nothing and lands back
		 * on the list like a successful one.
		 */
		action: async (ctx) => {
			let subject = ctx.subject;
			let result = await validate(ctx.formData, PasskeysIntentSchema);

			if (isFailure(result)) {
				ctx.log.note("passkey.form_invalid");
				return await passkeysPage(ctx, readRefusal(ctx));
			}

			let intent = result.data;

			if (intent.intent === "enrol") {
				let enrolled = await enrolPasskey(ctx, subject.id, intent.credential);
				if (isFailure(enrolled)) {
					return await passkeysPage(ctx, {
						enrol: refusalMessage(ctx, enrolled.error.reason),
					});
				}
				return backToList();
			}

			if (intent.intent === "rename") {
				let renamed = await ctx.models.passkeys.rename(subject.id, intent.passkeyId, intent.name);
				ctx.log.note(renamed ? "passkey.renamed" : "passkey.not_found");
				if (renamed) ctx.audit.person("passkey.renamed", subject.id);
				return backToList();
			}

			let owned = await ctx.models.passkeys.listBySubject(subject.id);
			let target = owned.find((passkey) => passkey.id === intent.passkeyId);
			let removed = await ctx.models.passkeys.remove(subject.id, intent.passkeyId);
			if (removed && target) {
				let queued = await ctx.email.queue(emails.passkeyRemoved, {
					to: subject.email_address,
					props: { name: target.name },
				});
				if (isFailure(queued)) {
					ctx.log.warn("passkey.notice_not_queued", { error: queued.error.message });
				}
			}
			ctx.log.note(removed ? "passkey.removed" : "passkey.not_found");
			if (removed) ctx.audit.person("passkey.removed", subject.id);
			return backToList();
		},
	},
});
