/**
 * The landing's last page: with the way into the free chapter, and for a book without one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_COPY, StoryBand } from "~/app/test/stories";
import Closing from "~/resources/views/book/landing/closing";

export default {
	usual: () => (
		<StoryBand>
			<Closing copy={STORY_COPY.closing} from="$49" sample />
		</StoryBand>
	),
	buyOnly: () => (
		<StoryBand>
			<Closing copy={STORY_COPY.closing} from="$49" sample={false} />
		</StoryBand>
	),
} satisfies Stories;
