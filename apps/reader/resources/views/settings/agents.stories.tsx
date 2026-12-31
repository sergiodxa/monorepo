/**
 * Story of the page that explains how an agent connects to the reader's library.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_SIDEBAR, StoryApp } from "~/app/test/stories";
import { STORY_ENDPOINT } from "~/app/test/story-settings";
import AgentsPage from "~/resources/views/settings/agents";
import SettingsPage from "~/resources/views/settings/settings";
import routes from "~/routes/web";

export const frames = STORY_SIDEBAR;

export default {
	agents: () => (
		<StoryApp heading={STORY_INTL.t("agent.page.heading")} path={routes.settings.href()}>
			<SettingsPage intl={STORY_INTL} current="agents" filters>
				<AgentsPage intl={STORY_INTL} endpoint={STORY_ENDPOINT} />
			</SettingsPage>
		</StoryApp>
	),
} satisfies Stories;
