/**
 * Story of the page a new token is shown on, the one time it can be read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_SIDEBAR, StoryApp } from "~/app/test/stories";
import { STORY_ENDPOINT } from "~/app/test/story-settings";
import MintedToken from "~/resources/views/settings/minted-token";
import SettingsPage from "~/resources/views/settings/settings";
import routes from "~/routes/web";

export const frames = STORY_SIDEBAR;

export default {
	mintedToken: () => (
		<StoryApp heading={STORY_INTL.t("agent.minted.heading")} path={routes.settings.href()}>
			<SettingsPage intl={STORY_INTL} current="agents" filters>
				<MintedToken
					intl={STORY_INTL}
					token="reader_example_0000000000000000000000000000000000000000"
					endpoint={STORY_ENDPOINT}
				/>
			</SettingsPage>
		</StoryApp>
	),
} satisfies Stories;
