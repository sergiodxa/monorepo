/**
 * Asking for a link that resets a password: the form as it opens and with an address it refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT, StoryPage } from "~/app/test/stories";
import ForgotPasswordView from "~/resources/views/password/forgot";
import routes from "~/routes/web";

const { t } = STORY_CONTEXT.intl;

/** The form as it opens. */
const PAGE = {
	title: t("password.forgot.title"),
	description: t("password.forgot.description"),
	email: {
		label: t("password.forgot.email.label"),
		placeholder: t("password.forgot.email.placeholder"),
	},
	value: "",
	botCheck: null,
	submit: t("password.forgot.submit"),
	back: { label: t("password.forgot.back"), href: routes.authorize.href() },
	issues: [],
};

export default {
	empty: () => (
		<StoryPage>
			<ForgotPasswordView {...PAGE} />
		</StoryPage>
	),
	refused: () => (
		<StoryPage>
			<ForgotPasswordView
				{...PAGE}
				value="ada@example"
				issues={[{ message: t("password.forgot.errors.invalid"), path: ["email"] }]}
			/>
		</StoryPage>
	),
} satisfies Stories;
