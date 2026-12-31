/**
 * One visit on a page of its own: the line it has in the audit log, over every entry in order. The
 * entries load in parts, so a visit of any length opens at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { SettingsSection } from "@sdxc/ui/app";

import type { NextPart as NextPartOf } from "~/app/http/responses/list-part";
import type { AuditVisitItem, AuditVisitRow } from "~/app/http/view-models/audit";

import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import { VisitRail, VisitSteps, VisitSummary } from "~/resources/views/admin/audit-visit";
import { NextPart } from "~/resources/views/admin/next-part";

/** Some entries of the visit, and whatever loads the ones after them. */
export function VisitPart(
	handle: Handle<{
		intl: I18n<any>;
		rows: AuditVisitRow[];
		later: NextPartOf | null;
		labels: { refused: string; later: string };
	}>,
) {
	return () => {
		let { intl, rows, later, labels } = handle.props;
		return (
			<>
				<VisitSteps rows={rows} intl={intl} refused={labels.refused} />
				{later && <NextPart href={later.href} src={later.src} label={labels.later} />}
			</>
		);
	};
}

/** Renders the visit over its first entries. */
export default function AuditVisitView(
	handle: Handle<{
		intl: I18n<any>;
		visit: AuditVisitItem;
		children: RemixNode;
	}>,
) {
	return () => {
		let { intl, visit, children } = handle.props;
		return (
			<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
				<SettingsSection.Card>
					<div>
						<VisitSummary visit={visit} intl={intl} />
						<VisitRail>{children}</VisitRail>
					</div>
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}
