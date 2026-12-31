/**
 * The page that adds many monitors at once: ready for a list, with the report of an import that left
 * lines out, and with a list the app refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { refused, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import MonitorsImportView from "~/resources/views/monitors/import-view";

/** What every state of the page is shown with. */
const PAGE = { team: STORY_TEAM, intl: STORY_INTL };

export default {
	empty: () => <MonitorsImportView {...PAGE} />,
	report: () => (
		<MonitorsImportView
			{...PAGE}
			report={{
				created: 47,
				overflow: 12,
				rejected: [
					{ line: 4, input: "acme", reason: "invalidUrl" },
					{ line: 9, input: "https://acme.example.com/", reason: "duplicate" },
					{
						line: 31,
						input: "https://exports.internal.acme.example.com/v3/invoices/health?region=eu-cen…",
						reason: "tooLong",
					},
				],
			}}
		/>
	),
	refused: () => (
		<MonitorsImportView
			{...PAGE}
			submission={refused(
				{ urls: "", interval_seconds: "300" },
				{ urls: STORY_INTL.t("page.monitorForm.errors.importUrls", { limit: 50 }) },
			)}
		/>
	),
} satisfies Stories;
