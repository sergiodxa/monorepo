/**
 * The team's status pages: public, private and one that reports on nothing, and none yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_LOCALE, STORY_TEAM } from "~/app/test/stories";
import { LONG_NAME, statusPage } from "~/app/test/story-records";
import StatusPageListView from "~/resources/views/status-pages/list";

/** What every state of the list is shown with. */
const PAGE = { team: STORY_TEAM, intl: STORY_INTL, locale: STORY_LOCALE };

export default {
	usual: () => (
		<StatusPageListView
			{...PAGE}
			pages={[
				statusPage(),
				statusPage({ id: "page_internal", name: "Internal", slug: "internal", is_public: false }),
				statusPage({
					id: "page_long",
					name: LONG_NAME,
					slug: "accounting-archive-exports-frankfurt-and-every-other-region",
				}),
			]}
			countsByPageId={
				new Map([
					["page_acme", 12],
					["page_long", 3],
				])
			}
		/>
	),
	empty: () => <StatusPageListView {...PAGE} pages={[]} countsByPageId={new Map()} />,
} satisfies Stories;
