/**
 * The list of published schemas, with one that answers at a versioned address too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock } from "~/app/test/stories";
import { PUBLISHED_SCHEMAS } from "~/resources/content/schemas";
import SchemasView from "~/resources/views/schemas";

export default {
	usual: () => (
		<StoryBlock column>
			<SchemasView
				description="The JSON Schemas the packages publish, each at an address an editor can read."
				schemas={PUBLISHED_SCHEMAS}
			/>
		</StoryBlock>
	),
} satisfies Stories;
