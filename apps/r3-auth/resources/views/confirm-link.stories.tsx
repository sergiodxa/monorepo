/**
 * The question an emailed link opens, with its one button: undoing a change of address, which has a
 * lot to explain, and stopping someone's recovery, which has little.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT, StoryPage } from "~/app/test/stories";
import ConfirmLinkView from "~/resources/views/confirm-link";
import routes from "~/routes/web";

const { t } = STORY_CONTEXT.intl;

export default {
	undoEmailChange: () => (
		<StoryPage>
			<ConfirmLinkView
				title={t("emailUndo.confirm.title")}
				description={t("emailUndo.confirm.description")}
				action={routes.emailUndo.action.href()}
				fields={{ token: "sample-token" }}
				submit={t("emailUndo.confirm.submit")}
			/>
		</StoryPage>
	),
	stopRecovery: () => (
		<StoryPage>
			<ConfirmLinkView
				title={t("recoverStop.confirm.title")}
				description={t("recoverStop.confirm.description")}
				action={routes.recoverStop.action.href()}
				fields={{ token: "sample-token" }}
				submit={t("recoverStop.confirm.submit")}
			/>
		</StoryPage>
	),
} satisfies Stories;
