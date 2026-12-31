/**
 * The documentation's front page, with its popular guides and every section.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_DOCS, STORY_DOC_LIST, DocsPage } from "~/app/test/stories-public";
import DocsHubView from "~/resources/views/docs/hub";

export default {
	Hub: () => (
		<DocsPage>
			<DocsHubView
				sections={STORY_DOCS}
				start={STORY_DOC_LIST.slice(0, 3)}
				popular={[
					{ doc: STORY_DOC_LIST[1]!, area: "monitor" },
					{ doc: STORY_DOC_LIST[2]!, area: "alerts" },
					{ doc: STORY_DOC_LIST[3]!, area: "status-page" },
				]}
				t={STORY_T}
			/>
		</DocsPage>
	),
} satisfies Stories;
