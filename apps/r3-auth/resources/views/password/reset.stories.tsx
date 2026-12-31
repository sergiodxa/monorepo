/**
 * Choosing a new password from an emailed link: the form as it opens, with a password the policy
 * refused, and with two that differ.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { PASSWORD_MIN_LENGTH } from "~/app/services/password-policy";
import { STORY_CONTEXT, StoryPage } from "~/app/test/stories";
import ResetPasswordView from "~/resources/views/password/reset";

const { t } = STORY_CONTEXT.intl;

/** The form as it opens. */
const PAGE = {
	title: t("password.reset.title"),
	description: t("password.reset.description"),
	token: "sample-token",
	password: {
		label: t("password.reset.password.label"),
		description: t("password.policy.tooShort", { minLength: PASSWORD_MIN_LENGTH }),
	},
	confirmation: { label: t("password.reset.confirmation.label") },
	minLength: PASSWORD_MIN_LENGTH,
	show: t("passwordField.show"),
	submit: t("password.reset.submit"),
	issues: [],
};

export default {
	empty: () => (
		<StoryPage>
			<ResetPasswordView {...PAGE} />
		</StoryPage>
	),
	passwordRefused: () => (
		<StoryPage>
			<ResetPasswordView
				{...PAGE}
				issues={[{ message: t("password.policy.breached"), path: ["password"] }]}
			/>
		</StoryPage>
	),
	mismatch: () => (
		<StoryPage>
			<ResetPasswordView
				{...PAGE}
				issues={[{ message: t("password.reset.errors.mismatch"), path: ["passwordConfirmation"] }]}
			/>
		</StoryPage>
	),
} satisfies Stories;
