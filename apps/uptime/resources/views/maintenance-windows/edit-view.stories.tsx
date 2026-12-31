/**
 * The page that edits a maintenance window: under way, one that repeats, refused with an issue
 * beside each field, and with the dialog that confirms deleting it open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { refused, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import { LONG_NAME, maintenanceWindow, SCOPE_GROUPS } from "~/app/test/story-records";
import EditMaintenanceWindowView from "~/resources/views/maintenance-windows/edit-view";

const { t } = STORY_INTL;

/** What every state of the page is shown with. */
const PAGE = { team: STORY_TEAM, intl: STORY_INTL, scopeGroups: SCOPE_GROUPS, isActive: false };

export default {
	underWay: () => <EditMaintenanceWindowView {...PAGE} window={maintenanceWindow()} isActive />,
	recurring: () => (
		<EditMaintenanceWindowView
			{...PAGE}
			window={maintenanceWindow({
				is_recurring: true,
				recurring_pattern: "weekly:monday:02:00-04:00",
			})}
		/>
	),
	refused: () => (
		<EditMaintenanceWindowView
			{...PAGE}
			window={maintenanceWindow()}
			submission={refused(
				{ name: "", starts_at: "2026-12-12T04:00", ends_at: "2026-12-12T02:00" },
				{
					name: t("page.maintenanceWindows.form.issues.name"),
					ends_at: t("page.maintenanceWindows.form.issues.endsBeforeStart"),
				},
			)}
		/>
	),
	deleting: () => (
		<div data-story-press='[command="show-modal"]'>
			<EditMaintenanceWindowView {...PAGE} window={maintenanceWindow({ name: LONG_NAME })} />
		</div>
	),
} satisfies Stories;
