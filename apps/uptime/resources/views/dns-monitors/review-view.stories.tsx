/**
 * The review of what was found for a domain: a record in every group, the lines of a zone file
 * that could not be read, more names than one monitor takes, and nothing found.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import { DKIM_KEY, dnsMonitor, dnsRecord } from "~/app/test/story-records";
import DnsMonitorReviewView from "~/resources/views/dns-monitors/review-view";

/** What every state of the page is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	monitor: dnsMonitor(),
	records: [
		dnsRecord(),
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
			id: "record_api",
			name: "api.acme.example.com",
			value: "198.51.100.4",
			source: "zone_file",
			status: "missing",
			last_seen_at: null,
		}),
	],
};

export default {
	everyGroup: () => <DnsMonitorReviewView {...PAGE} />,
	unreadLines: () => (
		<DnsMonitorReviewView
			{...PAGE}
			records={[dnsRecord()]}
			report={{
				rejected: [
					{ line: 3, input: "$INCLUDE mail.zone", reason: "includeDirective" },
					{
						line: 18,
						input: `s2._domainkey IN TXT "${DKIM_KEY.slice(0, 180)}`,
						reason: "malformed",
					},
				],
				duplicates: [
					{
						line: 22,
						firstLine: 7,
						input: "@ 300 IN A 203.0.113.10",
						name: "acme.example.com",
						type: "A",
					},
				],
			}}
		/>
	),
	tooManyNames: () => (
		<DnsMonitorReviewView
			{...PAGE}
			records={Array.from({ length: 160 }, (_, index) =>
				dnsRecord({
					id: `record_${index}`,
					name: `host-${index + 1}.acme.example.com`,
					value: `198.51.100.${index + 1}`,
				}),
			)}
		/>
	),
	nothingFound: () => <DnsMonitorReviewView {...PAGE} records={[]} />,
} satisfies Stories;
