/**
 * Proving the inbox before an account gets a password: the button that mails the code, the field for
 * it, and a wrong one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { EMAIL_CODE_LENGTH } from "~/app/services/email-code-sign-in";
import { STORY_CONTEXT, StoryPage } from "~/app/test/stories";
import PasswordConfirmView from "~/resources/views/password-confirm";

const { t } = STORY_CONTEXT.intl;

/** The step before any code was sent. */
const PAGE = {
	app: { name: "Reader", logoUrl: null },
	title: t("passwordConfirm.title"),
	description: t("passwordConfirm.description", { address: "ada@example.com" }),
	sent: false,
	error: null,
	labels: {
		send: t("passwordConfirm.send"),
		resend: t("authorize.forms.emailCode.resend"),
		code: t("passwordConfirm.code"),
		digits: Array.from({ length: EMAIL_CODE_LENGTH }, (_, index) =>
			t("codeField.digit", { position: index + 1, length: EMAIL_CODE_LENGTH }),
		),
		submit: t("passwordConfirm.submit"),
		back: t("passwordConfirm.back"),
	},
};

/** The step while a code is on its way. */
const SENT_PAGE = {
	...PAGE,
	description: t("passwordConfirm.sent", { address: "ada@example.com" }),
	sent: true,
};

export default {
	start: () => (
		<StoryPage>
			<PasswordConfirmView {...PAGE} />
		</StoryPage>
	),
	codeSent: () => (
		<StoryPage>
			<PasswordConfirmView {...SENT_PAGE} />
		</StoryPage>
	),
	codeRefused: () => (
		<StoryPage>
			<PasswordConfirmView
				{...SENT_PAGE}
				error={t("authorize.errors.codeInvalid", { attempts: 4 })}
			/>
		</StoryPage>
	),
} satisfies Stories;
