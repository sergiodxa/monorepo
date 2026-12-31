/**
 * The page that creates an alert: empty, and refused with an
 * issue beside each field.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { refused, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import StoryIntl from "~/app/test/story-intl";
import { SCOPE_GROUPS } from "~/app/test/story-records";
import NewAlertView from "~/resources/views/alerts/new-view";

const { t } = STORY_INTL;

/** What every state of the page is shown with. */
const PAGE = { team: STORY_TEAM, intl: STORY_INTL, scopeGroups: SCOPE_GROUPS };

export default {
	empty: () => (
		<StoryIntl>
			<NewAlertView {...PAGE} />
		</StoryIntl>
	),
	refused: () => (
		<StoryIntl>
			<NewAlertView
				{...PAGE}
				submission={refused(
					{ name: "", strategy: "email", email_to: "oncall", cooldown_minutes: "9000" },
					{
						name: t("page.alerts.form.issues.name"),
						email_to: t("page.alerts.form.issues.emailTo"),
						cooldown_minutes: t("page.alerts.form.issues.cooldownMinutes"),
					},
				)}
			/>
		</StoryIntl>
	),
} satisfies Stories;
