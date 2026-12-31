/**
 * The page someone downloads their data from, which reads the same for everyone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT } from "~/app/test/stories";
import DownloadView from "~/resources/views/account/download";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

export default {
	page: () => (
		<DownloadView
			title={t("download.contents.title")}
			items={[
				t("download.contents.profile"),
				t("download.contents.signIn"),
				t("download.contents.sessions"),
				t("download.contents.apps"),
				t("download.contents.support"),
				t("download.contents.activity"),
			]}
			secrets={t("download.contents.secrets")}
			apps={t("download.apps")}
			submit={t("download.submit")}
		/>
	),
} satisfies Stories;
