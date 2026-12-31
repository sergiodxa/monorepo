/**
 * Builds the logo control both client forms render: the app's current logo or initial, the
 * control's copy, and what a refused form says about the logo. A file input comes back empty
 * from a refusal, so an administrator who had chosen one is asked for it again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { LogoOwner } from "~/app/services/logo-url";
import type { PictureProblem } from "~/app/services/picture-image";
import type { LogoFieldProps } from "~/resources/components/logo-field";

import { submittedLogo } from "~/app/http/validators/picture";
import { logoSrc } from "~/app/services/logo-url";

/** The app a form is about; one being registered has at most the name typed so far. */
export interface LogoFieldApp {
	name: string;
	client?: LogoOwner;
}

/** The control before anything was submitted. */
export function logoField(ctx: Pick<AppContext, "intl">, app: LogoFieldApp): LogoFieldProps {
	let t = ctx.intl.t;
	return {
		src: app.client ? logoSrc(app.client) : null,
		initial: app.name.trim().charAt(0).toUpperCase(),
		removing: false,
		labels: {
			caption: t("admin.clients.form.logo.label"),
			hint: t("admin.clients.form.logo.hint"),
			add: t("admin.clients.form.logo.add"),
			change: t("admin.clients.form.logo.change"),
			remove: t("admin.clients.form.logo.remove"),
			keep: t("admin.clients.form.logo.keep"),
			problems: {
				type: t("admin.clients.form.logo.errors.type"),
				damaged: t("admin.clients.form.logo.errors.damaged"),
			},
		},
		error: null,
		focusOnLoad: false,
	};
}

/**
 * The control on a refused form.
 *
 * @param problem - What is wrong with the logo, or `null` when another field was refused.
 */
export function refusedLogoField(
	ctx: AppContext,
	app: LogoFieldApp,
	problem: PictureProblem | null,
): LogoFieldProps {
	let t = ctx.intl.t;
	let field = logoField(ctx, app);
	if (problem) {
		return { ...field, error: t(`admin.clients.form.logo.errors.${problem}`), focusOnLoad: true };
	}

	let { type } = submittedLogo(ctx.formData);
	return {
		...field,
		removing: type === "remove",
		error: type === "file" ? t("admin.clients.form.logo.errors.again") : null,
	};
}
