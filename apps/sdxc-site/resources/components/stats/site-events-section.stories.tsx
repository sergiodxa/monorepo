/**
 * What readers searched for and what agents asked: a month of it, a month with nothing, and none
 * stored.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_EVENTS } from "~/app/test/stats-stories";
import SiteEventsSection from "~/resources/components/stats/site-events-section";

export default {
	usual: () => <SiteEventsSection events={STORY_EVENTS} />,
	nothingStored: () => <SiteEventsSection events={null} />,
	quietMonth: () => (
		<SiteEventsSection
			events={{
				...STORY_EVENTS,
				searches: { page: 0, dialog: 0, search_docs: 0, search_packages: 0 },
				hitCount: 0,
				hits: [],
				missCount: 0,
				misses: [],
				rejectedCount: 0,
				toolCallCount: 0,
				tools: [],
				packages: [],
			}}
		/>
	),
} satisfies Stories;
