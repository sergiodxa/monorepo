/**
 * The moment a sign-out waits for other apps to hear about it. The stories server stops the page
 * from moving on, so it stays as a person sees it for two seconds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT, STORY_ASSETS } from "~/app/test/stories";
import LogoutFrontchannelView from "~/resources/views/logout-frontchannel";

const { t } = STORY_CONTEXT.intl;

export default {
	signingOut: () => (
		<LogoutFrontchannelView
			assets={STORY_ASSETS}
			documentTitle={t("logout.documentTitle")}
			title={t("logout.progress.title")}
			signingOut={t("logout.progress.description")}
			continueLabel={t("logout.continue")}
			urls={[{ clientId: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55", url: "about:blank" }]}
			redirectUri="https://reader.example.com/signed-out"
		/>
	),
} satisfies Stories;
