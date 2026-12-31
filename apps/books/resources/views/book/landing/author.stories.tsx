/**
 * The author band, with the portrait, the bio, the credentials and the links.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_COPY, StoryBand } from "~/app/test/stories";
import Author from "~/resources/views/book/landing/author";

export default {
	usual: () => (
		<StoryBand>
			<Author author={STORY_COPY.author} />
		</StoryBand>
	),
} satisfies Stories;
