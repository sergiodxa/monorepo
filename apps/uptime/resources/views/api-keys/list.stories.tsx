/**
 * The team's API keys: in use, never used, expired and allowed everything, with one just created
 * shown whole, and none yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import StoryIntl from "~/app/test/story-intl";
import { apiKey, DAY, LONG_NAME } from "~/app/test/story-records";
import { apiKeyScopes } from "~/database/schema";
import ApiKeyListView from "~/resources/views/api-keys/list";

/** What every state of the list is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	now: STORY_NOW,
	apiKeys: [
		apiKey(),
		apiKey({
			id: "key_unused",
			name: LONG_NAME,
			last_used_at: null,
			expires_at: minutesAgo(-30 * DAY),
		}),
		apiKey({ id: "key_expired", name: "Old dashboard", expires_at: minutesAgo(3 * DAY) }),
		apiKey({ id: "key_all", name: "Agent", scopes: [...apiKeyScopes] }),
	],
};

export default {
	usual: () => <ApiKeyListView {...PAGE} />,
	justCreated: () => (
		<StoryIntl>
			<ApiKeyListView
				{...PAGE}
				newApiKey={{
					name: "Deploy script",
					key: "up_example_0000000000000000000000000000000000000000000000000000",
				}}
			/>
		</StoryIntl>
	),
	deleting: () => (
		<div data-story-press='tbody tr:nth-child(2) [command="show-modal"]'>
			<ApiKeyListView {...PAGE} />
		</div>
	),
	empty: () => <ApiKeyListView {...PAGE} apiKeys={[]} />,
} satisfies Stories;
