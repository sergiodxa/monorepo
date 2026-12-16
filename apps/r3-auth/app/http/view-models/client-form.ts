/**
 * The copy registering and editing a client share, resolved once per request, so the two
 * controllers ask for the same words about the same fields.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";

/** Copy for the shared fields, the form around them, and the secret's one-time reveal. */
export type ClientFormLabels = ReturnType<typeof clientFormLabels>;

/**
 * Resolves the shared copy.
 *
 * @param revealTitle - What the reveal says just happened, which differs between the two.
 */
export function clientFormLabels(ctx: AppContext, revealTitle: string) {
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
			},
			description: {
				label: t("admin.clients.form.description.label"),
				placeholder: t("admin.clients.form.description.placeholder"),
			},
			logoUrl: {
				label: t("admin.clients.form.logoUrl.label"),
				placeholder: t("admin.clients.form.logoUrl.placeholder"),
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
		form: {
			submit: t("admin.clients.form.submit"),
			cancel: t("admin.clients.form.cancel"),
			invalid: t("admin.clients.form.invalid"),
		},
		reveal: {
			title: revealTitle,
			warning: t("admin.clients.secretWarning"),
			id: t("admin.clients.detail.id"),
			secret: t("admin.clients.detail.secret"),
			view: t("admin.clients.actions.view"),
			copy: t("admin.clients.actions.copy"),
			copied: t("admin.clients.actions.copied"),
		},
	};
}
