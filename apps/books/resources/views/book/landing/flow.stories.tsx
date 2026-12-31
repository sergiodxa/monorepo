/**
 * The flow the book teaches, played between the browser, the app and the server.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_COPY, StoryBand } from "~/app/test/stories";
import Flow from "~/resources/views/book/landing/flow";

export default {
	usual: () => (
		<StoryBand>
			<Flow copy={STORY_COPY.flow} />
		</StoryBand>
	),
} satisfies Stories;
