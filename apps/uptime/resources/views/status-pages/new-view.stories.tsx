/**
 * The page that creates a status page: with services to list, for a team with none, and refused
 * with an issue beside each field.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { refused, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import { SCOPE_GROUPS } from "~/app/test/story-records";
import NewStatusPageView from "~/resources/views/status-pages/new-view";

const { t } = STORY_INTL;

/** What every state of the page is shown with. */
const PAGE = { team: STORY_TEAM, intl: STORY_INTL, scopeGroups: SCOPE_GROUPS };

export default {
	empty: () => <NewStatusPageView {...PAGE} />,
	nothingToList: () => <NewStatusPageView {...PAGE} scopeGroups={[]} />,
	refused: () => (
		<NewStatusPageView
			{...PAGE}
			submission={refused(
				{ name: "", slug: "acme", title: "Acme", monitor_ids: "monitor_checkout" },
				{
					name: t("page.statusPages.form.issues.name"),
					slug: t("page.statusPages.form.issues.slugTaken"),
				},
			)}
		/>
	),
} satisfies Stories;
