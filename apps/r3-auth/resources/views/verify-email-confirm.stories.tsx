/**
 * The page a verification link opens, whose button is what confirms the address.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT, StoryPage } from "~/app/test/stories";
import VerifyEmailConfirmView from "~/resources/views/verify-email-confirm";

const { t } = STORY_CONTEXT.intl;

export default {
	asked: () => (
		<StoryPage>
			<VerifyEmailConfirmView
				title={t("verifyEmail.confirm.title")}
				description={t("verifyEmail.confirm.description")}
				token="sample-token"
				submit={t("verifyEmail.confirm.submit")}
			/>
		</StoryPage>
	),
} satisfies Stories;
