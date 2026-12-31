/**
 * The copy registering and editing a client share, resolved once per request, so the two
 * controllers ask for the same words about the same fields.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";

import { maxAgeInDays, SIGN_IN_MAX_AGES } from "~/app/services/sign-in-age";

/** Copy for the shared fields and the form around them. */
export type ClientFormLabels = ReturnType<typeof clientFormLabels>;

/** Copy for a secret's one-time reveal. */
export type SecretRevealLabels = ReturnType<typeof secretRevealLabels>;

/**
 * Resolves the copy around a secret shown once.
 *
 * @param title - What just happened: a client was registered, or it got another secret.
 */
export function secretRevealLabels(ctx: Pick<AppContext, "intl">, title: string) {
	let t = ctx.intl.t;

	return {
		title,
		warning: t("admin.clients.secretWarning"),
		id: t("admin.clients.detail.id"),
		secret: t("admin.clients.detail.secret"),
		view: t("admin.clients.actions.view"),
		copy: t("admin.clients.actions.copy"),
		copied: t("admin.clients.actions.copied"),
	};
}

/** The limit a refused form was submitted with, or `null` for none. */
export function submittedMaxAge(formData: FormData): number | null {
	return Number(formData.get("signInMaxAge")) || null;
}

/** Resolves the copy of the fields both forms share. */
export function clientFormLabels(ctx: Pick<AppContext, "intl">) {
	let t = ctx.intl.t;

	return {
		sections: {
			app: t("admin.clients.sections.app"),
			addresses: t("admin.clients.sections.addresses"),
			signIn: t("admin.clients.sections.signIn"),
		},
		fields: {
			name: {
				label: t("admin.clients.form.name.label"),
				placeholder: t("admin.clients.form.name.placeholder"),
				help: t("admin.clients.form.name.help"),
			},
			description: {
				label: t("admin.clients.form.description.label"),
				placeholder: t("admin.clients.form.description.placeholder"),
				help: t("admin.clients.form.description.help"),
			},
			websiteUrl: {
				label: t("admin.clients.form.websiteUrl.label"),
				placeholder: t("admin.clients.form.websiteUrl.placeholder"),
				help: t("admin.clients.form.websiteUrl.help"),
			},
			logoUrl: {
				label: t("admin.clients.form.logoUrl.label"),
				placeholder: t("admin.clients.form.logoUrl.placeholder"),
				help: t("admin.clients.form.logoUrl.help"),
			},
			redirectUri: {
				label: t("admin.clients.form.redirectUri.label"),
				itemLabel: t("admin.clients.form.redirectUri.item"),
				addLabel: t("admin.clients.form.addAddress"),
				removeLabel: t("admin.clients.form.removeAddress"),
				placeholder: t("admin.clients.form.redirectUri.placeholder"),
				help: t("admin.clients.form.redirectUri.help"),
			},
			logoutUri: {
				label: t("admin.clients.form.logoutUri.label"),
				itemLabel: t("admin.clients.form.logoutUri.item"),
				addLabel: t("admin.clients.form.addAddress"),
				removeLabel: t("admin.clients.form.removeAddress"),
				placeholder: t("admin.clients.form.logoutUri.placeholder"),
				help: t("admin.clients.form.logoutUri.help"),
			},
		},
		secondFactor: {
			description: t("admin.clients.form.secondFactorRequired.help"),
			label: t("admin.clients.form.secondFactorRequired.label"),
		},
		signInMaxAge: {
			label: t("admin.clients.form.signInMaxAge.label"),
			help: t("admin.clients.form.signInMaxAge.help"),
			options: [
				{ value: null, label: t("admin.clients.form.signInMaxAge.none") },
				...SIGN_IN_MAX_AGES.map((seconds) => ({
					value: seconds,
					label: t("admin.clients.signInMaxAge", { count: maxAgeInDays(seconds) }),
				})),
			],
		},
		form: {
			submit: t("admin.clients.form.submit"),
			cancel: t("admin.clients.form.cancel"),
			invalid: t("admin.clients.form.invalid"),
		},
	};
}
