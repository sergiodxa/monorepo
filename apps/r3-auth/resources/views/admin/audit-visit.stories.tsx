/**
 * Everything done in one visit: closed until somebody opens it, only refusals, one too long to
 * show whole, and its entries as they show once open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { SettingsSection } from "@sdxc/ui/app";

import type { AuditVisitItem, AuditVisitRow } from "~/app/http/view-models/audit";

import { STORY_CONTEXT } from "~/app/test/stories";
import { auditRow, ORIGIN } from "~/resources/views/admin/audit-entry.stories";
import { MENTIONS } from "~/resources/views/admin/audit-mention.stories";
import { AuditVisit, VisitRail, VisitSteps } from "~/resources/views/admin/audit-visit";

const { t } = STORY_CONTEXT.intl;

/** What the parts of a visit are worded with. */
const WORDING = {
	intl: STORY_CONTEXT.intl,
	refused: t("admin.audit.refused"),
	matched: t("admin.audit.visit.matched"),
};

/** An entry inside a visit, which already says where all of it came from. */
function visitRow(...entry: Parameters<typeof auditRow>): AuditVisitRow {
	return { ...auditRow(...entry), origin: [], named: false, matched: false };
}

/** What Ada did in one visit, oldest first. */
const ROWS: AuditVisitRow[] = [
	visitRow("e70", "sign_in.completed", "3:02", {
		client: MENTIONS.reader,
		facts: [t("admin.dashboard.methods.names.pwd")],
	}),
	visitRow("e71", "password.refused", "3:05", { refused: true }),
	visitRow("e72", "password.changed", "3:06"),
	visitRow("e73", "profile.updated", "3:11", {
		facts: [t("admin.audit.changed", { fields: "name and picture" })],
	}),
];

/** A visit that started with a sign-in. */
export const VISIT: AuditVisitItem = {
	kind: "visit",
	id: "0198c1f2-77ff-7c3a-9a44-1f0d2c9b7e70",
	actor: MENTIONS.ada,
	client: MENTIONS.reader,
	values: { start: "signIn", count: 3 },
	refused: t("admin.audit.visit.refused", { count: 1 }),
	origin: ORIGIN,
	at: {
		range: "Dec 10, 3:02 – 3:11 PM",
		full: "December 10 at 3:02 PM UTC",
		iso: "2026-12-10T15:02:00.000Z",
	},
	rows: ROWS,
	all: null,
};

/** A visit in which nobody got in. */
export const REFUSED_VISIT: AuditVisitItem = {
	...VISIT,
	id: "0198c1f2-77ff-7c3a-9a44-1f0d2c9b7e71",
	actor: MENTIONS.stranger,
	client: null,
	values: { start: "refused", count: 2 },
	refused: t("admin.audit.visit.refused", { count: 2 }),
	at: {
		range: "Dec 10, 2:02 – 2:03 PM",
		full: "December 10 at 2:02 PM UTC",
		iso: "2026-12-10T14:02:00.000Z",
	},
	rows: ["2:02", "2:03"].map((time, index) =>
		visitRow(`e8${String(index)}`, "sign_in.refused", time, {
			actor: MENTIONS.stranger,
			client: MENTIONS.reader,
			refused: true,
			values: { by: "stranger", method: "pwd" },
		}),
	),
};

/** A visit longer than its line shows, which links to a page with every entry. */
export const LONG_VISIT: AuditVisitItem = {
	...VISIT,
	id: "0198c1f2-77ff-7c3a-9a44-1f0d2c9b7e72",
	values: { start: "signIn", count: 127 },
	at: {
		range: "Dec 9, 3:02 – 5:47 PM",
		full: "December 9 at 3:02 PM UTC",
		iso: "2026-12-09T15:02:00.000Z",
	},
	all: {
		label: t("admin.audit.visit.all", { count: 128 }),
		href: "/admin/audit/visits/0198c1f2-77ff-7c3a-9a44-1f0d2c9b7e72",
	},
};

/** The visit's entries on a page about one of them, with one by an admin at the end. */
const MIXED_ROWS: AuditVisitRow[] = [
	...ROWS.map((row) => ({ ...row, matched: row.action === "password.changed" })),
	{
		...visitRow("e76", "sessions.ended", "3:14", {
			actor: MENTIONS.grace,
			values: { by: "admin" },
		}),
		origin: ["198.51.100.7"],
		named: true,
	},
];

/** A visit in the card that lists it. */
function VisitCard(handle: Handle<{ visit: AuditVisitItem }>) {
	return () => (
		<SettingsSection save="none">
			<SettingsSection.Card role="list">
				<AuditVisit visit={handle.props.visit} {...WORDING} />
			</SettingsSection.Card>
		</SettingsSection>
	);
}

export default {
	signedIn: () => <VisitCard visit={VISIT} />,
	refused: () => <VisitCard visit={REFUSED_VISIT} />,
	long: () => <VisitCard visit={LONG_VISIT} />,
	entries: () => (
		<VisitRail>
			<VisitSteps {...WORDING} rows={MIXED_ROWS} />
		</VisitRail>
	),
} satisfies Stories;
