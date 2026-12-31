/**
 * The page for an address that leads nowhere, with the ways back to the book and the homepage.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_COPY, STORY_LINKS, StoryBookPage } from "~/app/test/stories";
import NotFoundView from "~/resources/views/not-found";

export default {
	usual: () => (
		<StoryBookPage>
			<NotFoundView landing={STORY_LINKS.landing} copy={STORY_COPY} home={STORY_LINKS.home} />
		</StoryBookPage>
	),
} satisfies Stories;
