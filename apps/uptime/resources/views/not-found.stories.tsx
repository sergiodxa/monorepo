/**
 * A story for the page every unknown address answers with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import { STORY_T } from "~/app/test/stories-public";
import NotFoundView from "~/resources/views/not-found";
export default {
	"Not found": () => (
		<StoryPage>
			<NotFoundView
				title={STORY_T("notFound.title")}
				description={STORY_T("notFound.description")}
				goBackHomeLabel={STORY_T("notFound.goBackHome")}
			/>
		</StoryPage>
	),
} satisfies Stories;
