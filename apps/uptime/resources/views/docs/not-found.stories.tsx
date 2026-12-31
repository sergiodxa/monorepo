/**
 * The documentation's page for an address no guide has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_DOC_LIST, DocsPage } from "~/app/test/stories-public";
import DocsNotFoundView from "~/resources/views/docs/not-found";

export default {
	"Not found": () => (
		<DocsPage activePath="/docs/guides/monitor-everything">
			<DocsNotFoundView
				path="/docs/guides/monitor-everything"
				popular={STORY_DOC_LIST.slice(0, 4)}
				t={STORY_T}
			/>
		</DocsPage>
	),
} satisfies Stories;
