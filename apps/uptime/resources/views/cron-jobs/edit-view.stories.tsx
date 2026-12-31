/**
 * The page that edits a cron job: with the section that deletes it, for someone who may not
 * delete it, and with the dialog that confirms deleting it open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import { cronJob, LONG_NAME } from "~/app/test/story-records";
import EditCronJobView from "~/resources/views/cron-jobs/edit-view";

/** What every state of the page is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	canDelete: true,
	monitor: cronJob({ name: LONG_NAME, timezone: "Europe/Berlin", alert_on_late: true }),
};

export default {
	usual: () => <EditCronJobView {...PAGE} />,
	withoutDelete: () => <EditCronJobView {...PAGE} canDelete={false} />,
	deleting: () => (
		<div data-story-press='[command="show-modal"]'>
			<EditCronJobView {...PAGE} />
		</div>
	),
} satisfies Stories;
