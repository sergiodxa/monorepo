/**
 * The question an app's sign-out link opens on this server, before anything ends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT, STORY_ASSETS } from "~/app/test/stories";
import LogoutView from "~/resources/views/logout";

const { t } = STORY_CONTEXT.intl;

export default {
	asked: () => (
		<LogoutView
			assets={STORY_ASSETS}
			documentTitle={t("logout.documentTitle")}
			title={t("logout.title")}
			description={t("logout.description")}
			cta={t("logout.cta")}
			cancel={t("logout.cancel")}
		/>
	),
} satisfies Stories;
