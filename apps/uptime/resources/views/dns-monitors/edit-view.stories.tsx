/**
 * The page that edits a DNS monitor: as saved, refused, never given a zone file, and with the
 * dialog that confirms deleting it open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { refused, STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import { dnsMonitor, LONG_NAME } from "~/app/test/story-records";
import EditDnsMonitorView from "~/resources/views/dns-monitors/edit-view";

const { t } = STORY_INTL;

/** What every state of the page is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	now: STORY_NOW,
	canDelete: true,
	monitor: dnsMonitor(),
};

export default {
	usual: () => <EditDnsMonitorView {...PAGE} />,
	refused: () => (
		<EditDnsMonitorView
			{...PAGE}
			canDelete={false}
			monitor={dnsMonitor({ zone_file_imported_at: null })}
			submission={refused(
				{ name: "", domain: "", interval_seconds: "60", registration_warning_days: "900" },
				{
					name: t("page.dnsMonitors.form.issues.name"),
					domain: t("page.dnsMonitors.form.issues.domain"),
					interval_seconds: t("page.dnsMonitors.form.issues.interval"),
					registration_warning_days: t("page.dnsMonitors.form.issues.registrationWarningDays"),
				},
			)}
		/>
	),
	zoneFileRefused: () => (
		<EditDnsMonitorView
			{...PAGE}
			zoneFileSubmission={refused(
				{ zone_file: "" },
				{ zone_file: t("actions.importDnsMonitorZoneFile.errors.generic") },
			)}
		/>
	),
	deleting: () => (
		<div data-story-press='[command="show-modal"]'>
			<EditDnsMonitorView {...PAGE} monitor={dnsMonitor({ name: LONG_NAME })} />
		</div>
	),
} satisfies Stories;
