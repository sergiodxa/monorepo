/**
 * A story for the page a support visit gets where it may not go.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import { STORY_T } from "~/app/test/stories-public";
import VisitRefusedView from "~/resources/views/visit-refused";
export default {
	Refused: () => (
		<StoryPage>
			<VisitRefusedView
				title={STORY_T("support.refused.title")}
				description={STORY_T("support.refused.description", { person: "Ada Example" })}
				backLabel={STORY_T("support.refused.back")}
			/>
		</StoryPage>
	),
} satisfies Stories;
