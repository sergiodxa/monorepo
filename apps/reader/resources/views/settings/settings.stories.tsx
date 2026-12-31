/**
 * Stories of the settings page whole, with its navigation beside the sections on a wide screen
 * and above them on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import type { UserStore } from "~/app/models/user-store";

import { STORY_INTL, STORY_LOCALE, STORY_SIDEBAR, StoryApp } from "~/app/test/stories";
import { STORY_NOW } from "~/app/test/story-clock";
import {
	STORY_ENDPOINT,
	STORY_TOKENS,
	storyEntitlement,
	storyNotifications,
} from "~/app/test/story-settings";
import AppearanceSection from "~/resources/views/settings/appearance";
import CadenceSection from "~/resources/views/settings/cadence";
import FiltersSection from "~/resources/views/settings/filters";
import NotificationsSections from "~/resources/views/settings/notifications";
import PlanSection from "~/resources/views/settings/plan";
import ProfileSection from "~/resources/views/settings/profile";
import SettingsPage from "~/resources/views/settings/settings";
import TokensSection from "~/resources/views/settings/tokens";
import TransferSection from "~/resources/views/settings/transfer";
import routes from "~/routes/web";

export const frames = STORY_SIDEBAR;

namespace Settings {
	export interface Props {
		entitlement: UserStore.Entitlement;
		notifications?: Partial<UserStore.Notifications>;
		tokens?: UserStore.AgentToken[];
		/** Whether filters are switched on. */
		filters?: boolean;
	}
}

/** The settings with every section, as their controller assembles them. */
function Settings(handle: Handle<Settings.Props>) {
	return () => {
		let { entitlement, filters = true, notifications, tokens = STORY_TOKENS } = handle.props;
		return (
			<StoryApp heading={STORY_INTL.t("settings.heading")} path={routes.settings.href()}>
				<SettingsPage intl={STORY_INTL} current={null} filters={filters}>
					<PlanSection intl={STORY_INTL} entitlement={entitlement} billingFailed={false} />
					<ProfileSection intl={STORY_INTL} accountHref="https://auth.example.com/account" />
					<AppearanceSection
						intl={STORY_INTL}
						current={{ theme: "system", face: "sans" }}
						saved={false}
					/>
					<NotificationsSections
						intl={STORY_INTL}
						locale={STORY_LOCALE}
						now={STORY_NOW}
						notifications={storyNotifications(notifications)}
						notes={{ channels: null, quiet: null, devices: null }}
						vapidPublicKey="story"
					/>
					<CadenceSection
						intl={STORY_INTL}
						lastRefreshed={{
							short: STORY_INTL.t("settings.lastRefreshed", { date: "12 minutes ago" }),
						}}
					/>
					{filters && <FiltersSection intl={STORY_INTL} filters={3} />}
					<TokensSection
						intl={STORY_INTL}
						locale={STORY_LOCALE}
						now={STORY_NOW}
						tokens={tokens}
						entitled={entitlement.can.agent.connect}
						endpoint={STORY_ENDPOINT}
						note={null}
					/>
					<TransferSection intl={STORY_INTL} note={null} />
				</SettingsPage>
			</StoryApp>
		);
	};
}

export default {
	settings: () => <Settings entitlement={storyEntitlement()} />,
	freePlan: () => (
		<Settings
			entitlement={storyEntitlement({ tier: "free", feeds: 3, saved: 1 })}
			notifications={{ email: false, emailAllowed: false, devices: [], feeds: 0 }}
			tokens={[]}
			filters={false}
		/>
	),
} satisfies Stories;
