/**
 * The account's password: the form, a wrong current password, a new one that was refused, the
 * confirmation once it changed, and the way to a first one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { PASSWORD_MIN_LENGTH } from "~/app/services/password-policy";
import { STORY_CONTEXT } from "~/app/test/stories";
import AccountPasswordView from "~/resources/views/account/password";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

/** The form before anything is typed. */
const FORM = {
	kind: "form" as const,
	email: "ada@example.com",
	current: {
		label: t("changePassword.current"),
		showLabel: t("passwordField.show"),
		error: null,
	},
	next: {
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
	},
	submit: t("changePassword.submit"),
	forgot: t("password.forgot.link"),
};

export default {
	form: () => <AccountPasswordView state={FORM} />,
	currentRefused: () => (
		<AccountPasswordView
			state={{ ...FORM, current: { ...FORM.current, error: t("changePassword.errors.current") } }}
		/>
	),
	nextRefused: () => (
		<AccountPasswordView
			state={{ ...FORM, next: { ...FORM.next, error: t("password.policy.common") } }}
		/>
	),
	changed: () => (
		<AccountPasswordView
			state={{
				kind: "changed",
				title: t("changePassword.changed.title"),
				description: t("changePassword.changed.description"),
				action: t("changePassword.changed.action"),
			}}
		/>
	),
	noPassword: () => (
		<AccountPasswordView
			state={{
				kind: "none",
				title: t("changePassword.none.title"),
				description: t("changePassword.none.description"),
				submit: t("changePassword.none.submit"),
				email: "ada@example.com",
			}}
		/>
	),
} satisfies Stories;
