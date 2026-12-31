/**
 * The page that edits an HTTP monitor: with content checks, with none, for someone who may not
 * delete it, and with the dialogs that confirm a deletion open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import { contentCheck, DAY, LONG_NAME, monitor } from "~/app/test/story-records";
import EditMonitorView from "~/resources/views/monitors/edit-view";

/** What every state of the page is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	canDelete: true,
	monitor: monitor({
		name: LONG_NAME,
		ssl_expiry_source: "manual",
		ssl_expires_at: minutesAgo(-74 * DAY),
	}),
	contentChecks: [
		contentCheck(),
		contentCheck({
			id: "check_error",
			type: "not_contains",
			value: "Something went wrong while we were loading your invoices",
			case_sensitive: true,
		}),
		contentCheck({
			id: "check_build",
			type: "regex",
			value: 'data-build="[0-9a-f]{40}"',
			is_enabled: false,
		}),
	],
};

export default {
	contentChecks: () => <EditMonitorView {...PAGE} />,
	noContentChecks: () => (
		<EditMonitorView {...PAGE} canDelete={false} monitor={monitor()} contentChecks={[]} />
	),
	deleting: () => (
		<div data-story-press='[commandfor="delete-monitor"][command="show-modal"]'>
			<EditMonitorView {...PAGE} />
		</div>
	),
} satisfies Stories;
