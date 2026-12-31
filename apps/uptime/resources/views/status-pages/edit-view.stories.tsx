/**
 * The page that edits a status page: as saved, with a theme on, refused, and with the dialog that
 * confirms deleting it open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { refused, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import { LONG_NAME, SCOPE_GROUPS, statusPage } from "~/app/test/story-records";
import EditStatusPageView from "~/resources/views/status-pages/edit-view";

const { t } = STORY_INTL;

/** What every state of the page is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	scopeGroups: SCOPE_GROUPS,
	attachedIds: {
		monitorIds: ["monitor_checkout"],
		dnsMonitorIds: [],
		tcpMonitorIds: [],
		flowMonitorIds: [],
		cronJobIds: ["cron_exports"],
	},
};

export default {
	usual: () => <EditStatusPageView {...PAGE} page={statusPage()} />,
	refused: () => (
		<EditStatusPageView
			{...PAGE}
			page={statusPage()}
			submission={refused(
				{ name: "", slug: "acme", title: "Acme", monitor_ids: "monitor_checkout" },
				{
					name: t("page.statusPages.form.issues.name"),
					slug: t("page.statusPages.form.issues.slugTaken"),
				},
			)}
		/>
	),
	deleting: () => (
		<div data-story-press='[command="show-modal"]'>
			<EditStatusPageView {...PAGE} page={statusPage({ name: LONG_NAME })} />
		</div>
	),
} satisfies Stories;
