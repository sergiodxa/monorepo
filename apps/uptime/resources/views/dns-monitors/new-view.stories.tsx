/**
 * The page that adds a DNS monitor: empty, and refused with an issue beside each field.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { refused, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import NewDnsMonitorView from "~/resources/views/dns-monitors/new-view";

const { t } = STORY_INTL;

/** What every state of the page is shown with. */
const PAGE = { team: STORY_TEAM, intl: STORY_INTL };

export default {
	empty: () => <NewDnsMonitorView {...PAGE} />,
	refused: () => (
		<NewDnsMonitorView
			{...PAGE}
			submission={refused(
				{ name: "", domain: "acme", zone_file: "@ IN A 203.0.113.10", interval_seconds: "60" },
				{
					name: t("page.dnsMonitors.form.issues.name"),
					domain: t("page.dnsMonitors.form.issues.domain"),
					zone_file: t("actions.importDnsMonitorZoneFile.errors.tooManyNames", { limit: 150 }),
					interval_seconds: t("page.dnsMonitors.form.issues.interval"),
				},
			)}
		/>
	),
} satisfies Stories;
