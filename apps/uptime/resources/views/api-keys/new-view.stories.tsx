/**
 * The page that creates an API key: empty, and refused with every box as it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { refused, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import NewApiKeyView from "~/resources/views/api-keys/new-view";

/** What every state of the page is shown with. */
const PAGE = { team: STORY_TEAM, intl: STORY_INTL };

export default {
	empty: () => <NewApiKeyView {...PAGE} />,
	refused: () => (
		<NewApiKeyView
			{...PAGE}
			submission={refused(
				{ name: "", expires_at: "2027-03-01" },
				{
					name: STORY_INTL.t("page.apiKeys.fieldErrors.name"),
					scopes: STORY_INTL.t("page.apiKeys.fieldErrors.scopes"),
				},
			)}
		/>
	),
} satisfies Stories;
