/**
 * The report builder: on a first visit, for a team with status pages to report on, and with a
 * range it cannot report on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import { LONG_NAME } from "~/app/test/story-records";
import ReportBuilderView from "~/resources/views/reports/builder";

/** What every state of the page is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	values: { from: "2026-11-01", to: "2026-11-30", monitors: "all", dialect: "spreadsheet" },
	problem: null,
	statusPages: [],
	yesterday: "2026-12-09",
};

export default {
	firstVisit: () => <ReportBuilderView {...PAGE} />,
	ofAStatusPage: () => (
		<ReportBuilderView
			{...PAGE}
			values={{ ...PAGE.values, monitors: "status-page:page_long", dialect: "standard" }}
			statusPages={[
				{ id: "page_acme", name: "Acme status" },
				{ id: "page_long", name: LONG_NAME },
			]}
		/>
	),
	refusedRange: () => (
		<ReportBuilderView
			{...PAGE}
			values={{ ...PAGE.values, from: "2026-11-30", to: "2026-11-01" }}
			problem="reversed"
		/>
	),
} satisfies Stories;
