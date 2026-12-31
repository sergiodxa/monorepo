/**
 * A password field: for the password an account has, refused, and for a new one with its rule.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { maxIs } from "@sdxc/u/size";

import { PASSWORD_MIN_LENGTH } from "~/app/services/password-policy";
import { STORY_CONTEXT } from "~/app/test/stories";
import PasswordField from "~/resources/components/password-field";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

export default {
	current: () => (
		<div mix={maxIs("24rem")}>
			<PasswordField
				name="password"
				label={t("authorize.forms.password.label")}
				showLabel={t("passwordField.show")}
				autoComplete="current-password"
				error={null}
			/>
		</div>
	),
	refused: () => (
		<div mix={maxIs("24rem")}>
			<PasswordField
				name="password"
				label={t("authorize.forms.password.label")}
				showLabel={t("passwordField.show")}
				autoComplete="current-password"
				error={t("authorize.errors.accessDenied")}
			/>
		</div>
	),
	newPassword: () => (
		<div mix={maxIs("24rem")}>
			<PasswordField
				name="password"
				label={t("password.reset.password.label")}
				showLabel={t("passwordField.show")}
				autoComplete="new-password"
				minLength={PASSWORD_MIN_LENGTH}
				description={t("password.policy.tooShort", { minLength: PASSWORD_MIN_LENGTH })}
				error={null}
			/>
		</div>
	),
} satisfies Stories;
