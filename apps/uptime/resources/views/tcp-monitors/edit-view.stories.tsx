/**
 * The page that edits a TCP monitor: as saved, refused with an issue beside each field, for
 * someone who may not delete it, and with the dialog that confirms deleting it open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { refused, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import { LONG_NAME, tcpMonitor } from "~/app/test/story-records";
import EditTcpMonitorView from "~/resources/views/tcp-monitors/edit-view";

const { t } = STORY_INTL;

/** What every state of the page is shown with. */
const PAGE = { team: STORY_TEAM, intl: STORY_INTL, canDelete: true, monitor: tcpMonitor() };

export default {
	usual: () => <EditTcpMonitorView {...PAGE} />,
	refused: () => (
		<EditTcpMonitorView
			{...PAGE}
			canDelete={false}
			submission={refused(
				{ name: "", host: "", port: "70000", interval_seconds: "5", timeout_ms: "9" },
				{
					name: t("page.tcpMonitors.form.issues.name"),
					host: t("page.tcpMonitors.form.issues.host"),
					port: t("page.tcpMonitors.form.issues.port"),
					interval_seconds: t("page.tcpMonitors.form.issues.interval"),
					timeout_ms: t("page.tcpMonitors.form.issues.timeout"),
				},
			)}
		/>
	),
	deleting: () => (
		<div data-story-press='[command="show-modal"]'>
			<EditTcpMonitorView {...PAGE} monitor={tcpMonitor({ name: LONG_NAME })} />
		</div>
	),
} satisfies Stories;
