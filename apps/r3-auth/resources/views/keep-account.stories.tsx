/**
 * The question someone meets when they sign in to an account they asked to delete.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { formatMoment } from "~/app/http/view-models/two-step";
import { STORY_CONTEXT, STORY_NOW, StoryPage } from "~/app/test/stories";
import KeepAccountView from "~/resources/views/keep-account";

const { t } = STORY_CONTEXT.intl;

/** When the account goes, seven days from now. */
const DELETES_AT = STORY_NOW.getTime() + 7 * 24 * 60 * 60 * 1000;

export default {
	asked: () => (
		<StoryPage>
			<KeepAccountView
				title={t("keepAccount.title")}
				description={t("keepAccount.description", { date: formatMoment(DELETES_AT, "en") })}
				keep={t("keepAccount.keep")}
				leave={t("keepAccount.leave")}
			/>
		</StoryPage>
	),
} satisfies Stories;
