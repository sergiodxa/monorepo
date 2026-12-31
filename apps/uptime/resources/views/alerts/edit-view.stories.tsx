/**
 * The page that edits an alert: as saved, refused with an issue beside each field, and with the
 * dialog that confirms deleting it open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { refused, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import StoryIntl from "~/app/test/story-intl";
import { alert, LONG_NAME, SCOPE_GROUPS } from "~/app/test/story-records";
import EditAlertView from "~/resources/views/alerts/edit-view";

const { t } = STORY_INTL;

/** What every state of the page is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	scopeGroups: SCOPE_GROUPS,
	alert: alert({ monitor_type: "http", monitor_id: "monitor_checkout" }),
};

export default {
	usual: () => (
		<StoryIntl>
			<EditAlertView {...PAGE} />
		</StoryIntl>
	),
	refused: () => (
		<StoryIntl>
			<EditAlertView
				{...PAGE}
				submission={refused(
					{ name: "", strategy: "webhook", webhook_url: "hooks", cooldown_minutes: "-1" },
					{
						name: t("page.alerts.form.issues.name"),
						webhook_url: t("page.alerts.form.issues.webhookUrl"),
						cooldown_minutes: t("page.alerts.form.issues.cooldownMinutes"),
					},
				)}
			/>
		</StoryIntl>
	),
	deleting: () => (
		<div data-story-press='[command="show-modal"]'>
			<StoryIntl>
				<EditAlertView {...PAGE} alert={alert({ name: LONG_NAME })} />
			</StoryIntl>
		</div>
	),
} satisfies Stories;
