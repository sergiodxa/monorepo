/**
 * The log's list: its newest part with older ones to load, and its end. The older part loads
 * as the list is scrolled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories, StoryFrames } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { SettingsSection } from "@sdxc/ui/app";

import type { AuditItem } from "~/app/http/view-models/audit";

import { STORY_CONTEXT } from "~/app/test/stories";
import { ENTRIES } from "~/resources/views/admin/audit-entry.stories";
import AuditList from "~/resources/views/admin/audit-list";
import { LONG_VISIT, REFUSED_VISIT, VISIT } from "~/resources/views/admin/audit-visit.stories";

const { t } = STORY_CONTEXT.intl;

/** Visits and entries that stand alone, newest first. */
const ITEMS: AuditItem[] = [
	VISIT,
	{ kind: "entry", row: ENTRIES.edited },
	REFUSED_VISIT,
	{ kind: "entry", row: ENTRIES.byCommand },
	{ kind: "entry", row: ENTRIES.byDeleted },
	LONG_VISIT,
];

/** The part of them about one app, Reader. */
export const READER_ITEMS: AuditItem[] = [
	VISIT,
	{ kind: "entry", row: ENTRIES.edited },
	REFUSED_VISIT,
	LONG_VISIT,
];

/** The part of them about one person, Ada. */
export const ADA_ITEMS: AuditItem[] = [VISIT, { kind: "entry", row: ENTRIES.bySystem }, LONG_VISIT];

/** The words of the list. */
const LABELS = {
	list: t("admin.audit.title"),
	refused: t("admin.audit.refused"),
	matched: t("admin.audit.visit.matched"),
	older: t("admin.audit.older"),
	end: t("admin.audit.end"),
};

/** Where the part before these entries is. */
const OLDER = {
	href: "/admin/audit?before=0198c1f2-66ee-7c3a-9a44-1f0d2c9b7e65",
	src: "/admin/audit?before=0198c1f2-66ee-7c3a-9a44-1f0d2c9b7e65&part=1",
};

/** The list as a page puts it in its card: up to its end, or with older entries to load. */
export function SampleAuditList(
	handle: Handle<{ items?: AuditItem[]; hasOlder?: boolean; isEnd?: boolean }>,
) {
	return () => {
		let { items = ITEMS, hasOlder = false, isEnd = false } = handle.props;
		return (
			<AuditList
				intl={STORY_CONTEXT.intl}
				items={items}
				older={hasOlder ? OLDER : null}
				isEnd={isEnd}
				labels={LABELS}
			/>
		);
	};
}

/** The part a list loads after its own. */
export const frames = {
	"/admin/audit": () => <SampleAuditList items={READER_ITEMS} isEnd />,
} satisfies StoryFrames;

export default {
	newest: () => (
		<SettingsSection save="none">
			<SettingsSection.Card>
				<SampleAuditList hasOlder />
			</SettingsSection.Card>
		</SettingsSection>
	),
	end: () => (
		<SettingsSection save="none">
			<SettingsSection.Card>
				<SampleAuditList isEnd />
			</SettingsSection.Card>
		</SettingsSection>
	),
} satisfies Stories;
