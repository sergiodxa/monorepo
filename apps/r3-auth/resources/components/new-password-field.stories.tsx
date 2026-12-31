/**
 * The field for a new password: waiting for one, and with the last one refused by the server. Type or
 * press the suggestion to follow the meter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { maxIs } from "@sdxc/u/size";

import type { NewPasswordFieldProps } from "~/resources/components/new-password-field";

import { PASSWORD_MIN_LENGTH } from "~/app/services/password-policy";
import { STORY_CONTEXT } from "~/app/test/stories";
import NewPasswordField from "~/resources/components/new-password-field";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** The field for an account whose address and username its password may not contain. */
const FIELD: NewPasswordFieldProps = {
	label: t("passwordOffer.password"),
	minLength: PASSWORD_MIN_LENGTH,
	rule: t("passwordOffer.rule", { minLength: PASSWORD_MIN_LENGTH }),
	strengthLabel: t("passwordOffer.strength.label"),
	strengths: {
		weak: t("passwordOffer.strength.weak"),
		fair: t("passwordOffer.strength.fair"),
		strong: t("passwordOffer.strength.strong"),
	},
	identifiers: ["ada@example.com", "ada"],
	showLabel: t("passwordField.show"),
	suggest: {
		offer: t("passwordOffer.suggest.offer"),
		another: t("passwordOffer.suggest.another"),
		copy: t("passwordOffer.suggest.copy"),
		copied: t("passwordOffer.suggest.copied"),
		keep: t("passwordOffer.suggest.keep"),
	},
	error: null,
};

export default {
	empty: () => (
		<div mix={maxIs("24rem")}>
			<NewPasswordField {...FIELD} />
		</div>
	),
	refused: () => (
		<div mix={maxIs("24rem")}>
			<NewPasswordField {...FIELD} error={t("password.policy.breached")} />
		</div>
	),
} satisfies Stories;
