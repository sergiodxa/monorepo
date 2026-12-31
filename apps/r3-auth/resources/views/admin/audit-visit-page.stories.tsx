/**
 * One visit on its own page: all of it, and a long one whose later entries load as it is scrolled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories, StoryFrames } from "@sdxc/stories";

import { STORY_CONTEXT } from "~/app/test/stories";
import AuditVisitView, { VisitPart } from "~/resources/views/admin/audit-visit-page";
import { LONG_VISIT, VISIT } from "~/resources/views/admin/audit-visit.stories";

const { intl } = STORY_CONTEXT;

/** The words around the entries. */
const LABELS = {
	refused: intl.t("admin.audit.refused"),
	later: intl.t("admin.audit.visit.later"),
};

/** Where the entries after these are. */
const LATER = {
	href: `/admin/audit/visits/${LONG_VISIT.id}?after=0198c1f2-66ee-7c3a-9a44-1f0d2c9b7e73`,
	src: `/admin/audit/visits/${LONG_VISIT.id}?after=0198c1f2-66ee-7c3a-9a44-1f0d2c9b7e73&part=1`,
};

/** The entries that follow a long visit's first ones. */
export const frames = {
	[`/admin/audit/visits/${LONG_VISIT.id}`]: () => (
		<VisitPart intl={intl} rows={VISIT.rows} later={null} labels={LABELS} />
	),
} satisfies StoryFrames;

export default {
	whole: () => (
		<AuditVisitView intl={intl} visit={VISIT}>
			<VisitPart intl={intl} rows={VISIT.rows} later={null} labels={LABELS} />
		</AuditVisitView>
	),
	long: () => (
		<AuditVisitView intl={intl} visit={LONG_VISIT}>
			<VisitPart intl={intl} rows={LONG_VISIT.rows} later={LATER} labels={LABELS} />
		</AuditVisitView>
	),
} satisfies Stories;
