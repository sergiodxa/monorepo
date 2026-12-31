/**
 * The site's 404 inside its document, which is the whole of what a reader with a wrong address
 * gets.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_SEARCH_FRAMES, StoryPage } from "~/app/test/stories";
import SiteHeader from "~/resources/components/site-header";
import NotFoundView from "~/resources/views/not-found";
import routes from "~/routes/web";

export const frames = STORY_SEARCH_FRAMES;

export default {
	usual: () => (
		<StoryPage>
			<SiteHeader activePath={routes.home.href()} />
			<NotFoundView />
		</StoryPage>
	),
} satisfies Stories;
