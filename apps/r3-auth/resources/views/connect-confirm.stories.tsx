/**
 * Proving an inbox before a GitHub sign-in reaches the account that uses it: the code on its way, a
 * wrong one, and the button for another once the last one is over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { EMAIL_CODE_LENGTH } from "~/app/services/email-code-sign-in";
import { STORY_CONTEXT, StoryPage } from "~/app/test/stories";
import { providerName } from "~/config/providers";
import ConnectConfirmView from "~/resources/views/connect-confirm";
import routes from "~/routes/web";

const { t } = STORY_CONTEXT.intl;

/** The step while a code works. */
const PAGE = {
	app: { name: "Reader", logoUrl: null },
	title: t("connectConfirm.title"),
	description: t("connectConfirm.sent", {
		address: "ada@example.com",
		provider: providerName("github"),
	}),
	sent: true,
	error: null,
	back: { label: t("connectConfirm.back"), href: routes.authorize.href() },
	labels: {
		send: t("connectConfirm.send"),
		resend: null,
		code: t("connectConfirm.code"),
		digits: Array.from({ length: EMAIL_CODE_LENGTH }, (_, index) =>
			t("codeField.digit", { position: index + 1, length: EMAIL_CODE_LENGTH }),
		),
		submit: t("connectConfirm.submit"),
		help: t("connectConfirm.help"),
	},
};

export default {
	codeSent: () => (
		<StoryPage>
			<ConnectConfirmView {...PAGE} />
		</StoryPage>
	),
	codeRefused: () => (
		<StoryPage>
			<ConnectConfirmView {...PAGE} error={t("authorize.errors.codeInvalid", { attempts: 4 })} />
		</StoryPage>
	),
	codeOver: () => (
		<StoryPage>
			<ConnectConfirmView
				{...PAGE}
				sent={false}
				description={t("authorize.errors.codeExhausted")}
				error={t("authorize.errors.codeExhausted")}
			/>
		</StoryPage>
	),
} satisfies Stories;
