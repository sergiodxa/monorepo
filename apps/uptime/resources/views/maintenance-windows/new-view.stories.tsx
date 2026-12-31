/**
 * The page that creates a maintenance window: empty, and refused with an issue beside each field.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { refused, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import { SCOPE_GROUPS } from "~/app/test/story-records";
import NewMaintenanceWindowView from "~/resources/views/maintenance-windows/new-view";

const { t } = STORY_INTL;

/** What every state of the page is shown with. */
const PAGE = { team: STORY_TEAM, intl: STORY_INTL, scopeGroups: SCOPE_GROUPS };

export default {
	empty: () => <NewMaintenanceWindowView {...PAGE} />,
	refused: () => (
		<NewMaintenanceWindowView
			{...PAGE}
			submission={refused(
				{ name: "", starts_at: "2026-12-12T04:00", ends_at: "2026-12-12T02:00" },
				{
					name: t("page.maintenanceWindows.form.issues.name"),
					ends_at: t("page.maintenanceWindows.form.issues.endsBeforeStart"),
				},
			)}
		/>
	),
} satisfies Stories;
