/**
 * A DNS monitor: with records in every state, with a registration nobody could read, with nothing
 * found yet, and with the dialog that confirms deleting it open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories, StoryFrames } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import {
	dailyStats,
	DAY,
	DKIM_KEY,
	dnsMonitor,
	dnsRecord,
	dnsResult,
} from "~/app/test/story-records";
import DnsMonitorCheckHistory from "~/resources/views/dns-monitors/check-history";
import DnsMonitorDetailView from "~/resources/views/dns-monitors/detail";
import DnsMonitorFigures from "~/resources/views/dns-monitors/figures";
import UptimeHistory from "~/resources/views/shared/uptime-history";
import routes from "~/routes/web";

const { cards } = routes.app.team.dnsMonitors;
const { t } = STORY_INTL;

/** The monitor whose parts answer. */
const CHECKED = { team: STORY_TEAM.slug, monitorId: "dns_acme" };

/** The monitor nothing has checked yet, whose parts answer with nothing to show. */
const NEW = { team: STORY_TEAM.slug, monitorId: "dns_new" };

/** What every part of the page is shown with. */
const PART = { intl: STORY_INTL, locale: STORY_LOCALE, now: STORY_NOW };

/** One sweep with each kind of finding, newest first. */
const RESULTS = [
	dnsResult({ status: "changed", records_changed: 1, records_missing: 1, records_new: 2 }),
	dnsResult({ id: "dns_result_2", checked_at: minutesAgo(DAY) }),
	dnsResult({
		id: "dns_result_3",
		status: "changed",
		records_changed: 1,
		queries_failed: 3,
		checked_at: minutesAgo(2 * DAY),
	}),
	dnsResult({
		id: "dns_result_4",
		status: "error",
		response_time_ms: null,
		error_message:
			"Every query failed: the resolver at cloudflare-dns.com answered 503 Service Unavailable for acme.example.com",
		checked_at: minutesAgo(3 * DAY),
	}),
];

export const frames = {
	[cards.results.href(CHECKED)]: () => <DnsMonitorFigures results={RESULTS} intl={STORY_INTL} />,
	[cards.uptimeHistory.href(CHECKED)]: () => (
		<UptimeHistory
			{...PART}
			title={t("page.dnsMonitorDetail.uptimeHistory")}
			dailyStats={dailyStats("dns", 80, { 0: 2, 12: 15 })}
		/>
	),
	[cards.checkHistory.href(CHECKED)]: () => <DnsMonitorCheckHistory {...PART} results={RESULTS} />,
	[cards.results.href(NEW)]: () => <DnsMonitorFigures results={[]} intl={STORY_INTL} />,
	[cards.uptimeHistory.href(NEW)]: () => (
		<UptimeHistory {...PART} title={t("page.dnsMonitorDetail.uptimeHistory")} dailyStats={[]} />
	),
	[cards.checkHistory.href(NEW)]: () => <DnsMonitorCheckHistory {...PART} results={[]} />,
} satisfies StoryFrames;

/** What every state of the page is shown with. */
const PAGE = {
	...PART,
	team: STORY_TEAM,
	canDelete: true,
	monitor: dnsMonitor({
		last_status: "changed",
		registration_status: "expiring",
		registration_expires_at: minutesAgo(-5 * DAY),
		registration_epp_statuses: [
			"clientDeleteProhibited",
			"clientTransferProhibited",
			"clientUpdateProhibited",
		],
	}),
	records: [
		dnsRecord(),
		dnsRecord({ id: "record_aaaa", record_type: "AAAA", value: "2001:db8::10", status: "changed" }),
		dnsRecord({
			id: "record_mx",
			record_type: "MX",
			value: "10 mail.acme.example.com",
			status: "missing",
			source: "zone_file",
		}),
		dnsRecord({
			id: "record_dkim",
			name: "s1._domainkey.acme.example.com",
			record_type: "TXT",
			value: DKIM_KEY,
		}),
		dnsRecord({
			id: "record_cname",
			name: "status.acme.example.com",
			record_type: "CNAME",
			value: "pages.example.net",
			status: "new",
			is_enabled: false,
		}),
		dnsRecord({
			id: "record_caa",
			record_type: "CAA",
			value: '0 issue "letsencrypt.org"',
			status: "error",
		}),
		dnsRecord({
			id: "record_ns",
			record_type: "NS",
			value: "ns1.example.net",
			status: "missing",
			is_enabled: false,
		}),
	],
};

export default {
	everyRecordState: () => <DnsMonitorDetailView {...PAGE} />,
	registrationUnreadable: () => (
		<DnsMonitorDetailView
			{...PAGE}
			records={[dnsRecord()]}
			monitor={dnsMonitor({
				registration_status: "unavailable",
				registration_expires_at: null,
				registrar: null,
				registrant: null,
				registration_redacted: ["registrant.contact"],
				registration_epp_statuses: null,
				registration_error: "unsupported-tld",
			})}
		/>
	),
	nothingFound: () => (
		<DnsMonitorDetailView
			{...PAGE}
			records={[]}
			monitor={dnsMonitor({
				id: NEW.monitorId,
				last_status: null,
				last_checked_at: null,
				zone_file_imported_at: null,
				registration_status: "unknown",
				registration_expires_at: null,
				registrar: null,
				registrant: null,
				registration_epp_statuses: null,
				registration_checked_at: null,
			})}
		/>
	),
	deleting: () => (
		<>
			<button
				type="button"
				commandfor="delete-dns-monitor"
				command="show-modal"
				data-story-press=""
			>
				{t("page.dnsMonitors.table.actions.delete")}
			</button>
			<DnsMonitorDetailView {...PAGE} />
		</>
	),
} satisfies Stories;
