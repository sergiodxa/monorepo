/**
 * The page that edits a flow monitor: as saved, refused over a spec that reaches an unverified
 * domain, and with the dialog that confirms deleting it open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { refused, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import { FLOW_SOURCE, flowMonitor, LONG_NAME } from "~/app/test/story-records";
import EditFlowMonitorView from "~/resources/views/flow-monitors/edit-view";

/** What every state of the page is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	canDelete: true,
	monitor: flowMonitor(),
	verifiedDomains: ["acme.example.com"],
};

export default {
	usual: () => <EditFlowMonitorView {...PAGE} />,
	refused: () => (
		<EditFlowMonitorView
			{...PAGE}
			canDelete={false}
			submission={refused(
				{ name: "Sign in", source: FLOW_SOURCE, interval_seconds: "900" },
				{ source: "Line 3: https://acme.example.org is not one of your verified domains." },
			)}
		/>
	),
	deleting: () => (
		<div data-story-press='[command="show-modal"]'>
			<EditFlowMonitorView {...PAGE} monitor={flowMonitor({ name: LONG_NAME })} />
		</div>
	),
} satisfies Stories;
