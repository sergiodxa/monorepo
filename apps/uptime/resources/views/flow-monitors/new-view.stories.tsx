/**
 * The page that creates a flow monitor: empty, for a team with no verified domain to reach, and
 * refused with an issue beside each field.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { refused, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import NewFlowMonitorView from "~/resources/views/flow-monitors/new-view";

const { t } = STORY_INTL;

/** What every state of the page is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	verifiedDomains: ["acme.example.com", "acme-status.example.net"],
};

export default {
	empty: () => <NewFlowMonitorView {...PAGE} />,
	noVerifiedDomains: () => <NewFlowMonitorView {...PAGE} verifiedDomains={[]} />,
	refused: () => (
		<NewFlowMonitorView
			{...PAGE}
			submission={refused(
				{ name: "", source: "", interval_seconds: "60" },
				{
					name: t("page.flowMonitors.form.errors.name"),
					source: t("page.flowMonitors.form.errors.source"),
					interval_seconds: t("page.flowMonitors.form.errors.interval"),
				},
			)}
		/>
	),
} satisfies Stories;
