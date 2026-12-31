/**
 * The audit log: everything, further down the list, filtered by app, about one person, with no
 * matches, and before anything happened.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT } from "~/app/test/stories";
import AuditView from "~/resources/views/admin/audit";
import {
	ADA_ITEMS,
	READER_ITEMS,
	SampleAuditList,
} from "~/resources/views/admin/audit-list.stories";

const { t } = STORY_CONTEXT.intl;

/** The log's own address. */
const LOG_URL = "https://auth.example.com/admin/audit";

/** The filters with nothing chosen. */
const FILTERS = {
	url: new URL(LOG_URL),
	locale: "en",
	label: t("admin.audit.filters.label"),
	search: {
		label: t("admin.audit.filters.person.label"),
		placeholder: t("admin.audit.filters.person.placeholder"),
	},
	apps: {
		label: t("admin.audit.filters.app"),
		options: [
			{ value: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55", label: "Reader" },
			{ value: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e57", label: "Uptime" },
		],
	},
	apply: t("admin.audit.filters.apply"),
	is: t("admin.audit.filters.is"),
	isAnyOf: t("admin.audit.filters.isAnyOf"),
	remove: t("admin.audit.filters.remove"),
	clear: t("admin.audit.filters.clear"),
	status: t("admin.audit.filters.found", { count: 137 }),
};

/** The same filters when they leave nothing. */
const NOTHING_FOUND = { ...FILTERS, status: t("admin.audit.filters.found", { count: 0 }) };

/** The words of a log with nothing in it. */
const LABELS = {
	empty: { title: t("admin.audit.empty.title"), description: t("admin.audit.empty.description") },
};

export default {
	everything: () => (
		<AuditView list={<SampleAuditList />} latest={null} filters={FILTERS} labels={LABELS} />
	),
	furtherDown: () => (
		<AuditView
			list={<SampleAuditList isEnd />}
			latest={{ label: t("admin.audit.latest"), href: "/admin/audit" }}
			filters={FILTERS}
			labels={LABELS}
		/>
	),
	byApp: () => (
		<AuditView
			list={<SampleAuditList items={READER_ITEMS} />}
			latest={null}
			filters={{
				...FILTERS,
				url: new URL(`${LOG_URL}?app=0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55`),
				status: t("admin.audit.filters.found", { count: 12 }),
			}}
			labels={LABELS}
		/>
	),
	onePerson: () => (
		<AuditView
			list={<SampleAuditList items={ADA_ITEMS} />}
			latest={null}
			filters={{ ...FILTERS, search: null }}
			labels={LABELS}
		/>
	),
	noMatches: () => (
		<AuditView
			list={null}
			latest={null}
			filters={{ ...NOTHING_FOUND, url: new URL(`${LOG_URL}?q=charles`) }}
			labels={{
				empty: {
					title: t("admin.audit.noMatches.title"),
					description: t("admin.audit.noMatches.description"),
				},
			}}
		/>
	),
	empty: () => <AuditView list={null} latest={null} filters={NOTHING_FOUND} labels={LABELS} />,
} satisfies Stories;
