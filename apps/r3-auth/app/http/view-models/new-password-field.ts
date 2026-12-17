/**
 * What the new-password field says and checks while a person types, wherever one is chosen: the
 * rule, the strength readings and the suggestion's copy. One source keeps every form that takes a
 * new password asking for the same thing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { Subject } from "~/app/models/subjects";
import type { NewPasswordFieldProps } from "~/resources/components/new-password-field";

import { PASSWORD_MIN_LENGTH } from "~/app/services/password-policy";

/**
 * The field's props for one account, whose address and username a password may not contain.
 *
 * @param error - Why the last password was refused, or `null`.
 */
export function newPasswordField(
	ctx: AppContext,
	subject: Subject,
	error: string | null,
): NewPasswordFieldProps {
	let t = ctx.intl.t;
	return {
		label: t("passwordOffer.password"),
		minLength: PASSWORD_MIN_LENGTH,
		rule: t("passwordOffer.rule", { minLength: PASSWORD_MIN_LENGTH }),
		strengthLabel: t("passwordOffer.strength.label"),
		strengths: {
			weak: t("passwordOffer.strength.weak"),
			fair: t("passwordOffer.strength.fair"),
			strong: t("passwordOffer.strength.strong"),
		},
		identifiers: [subject.email_address, subject.username],
		showLabel: t("passwordField.show"),
		suggest: {
			offer: t("passwordOffer.suggest.offer"),
			another: t("passwordOffer.suggest.another"),
			copy: t("passwordOffer.suggest.copy"),
			copied: t("passwordOffer.suggest.copied"),
			keep: t("passwordOffer.suggest.keep"),
		},
		error,
	};
}
