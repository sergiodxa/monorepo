/**
 * Stories of the sections choosing how a reader is told about new posts: with devices, with
 * nothing set up, on a plan without email, and after each thing they can do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import type { UserStore } from "~/app/models/user-store";
import type { NotificationsSections as NotificationsSectionsView } from "~/resources/views/settings/notifications";

import { STORY_INTL, STORY_LOCALE } from "~/app/test/stories";
import { STORY_NOW } from "~/app/test/story-clock";
import { storyNotifications } from "~/app/test/story-settings";
import NotificationsSections from "~/resources/views/settings/notifications";

namespace Sections {
	export interface Props {
		held?: Partial<UserStore.Notifications>;
		notes?: Partial<NotificationsSectionsView.Props["notes"]>;
	}
}

/** The three sections over what `held` changes about a reader with everything on. */
function Sections(handle: Handle<Sections.Props>) {
	return () => (
		<NotificationsSections
			intl={STORY_INTL}
			locale={STORY_LOCALE}
			now={STORY_NOW}
			notifications={storyNotifications(handle.props.held)}
			notes={{ channels: null, quiet: null, devices: null, ...handle.props.notes }}
			vapidPublicKey="story"
		/>
	);
}

export default {
	everythingOn: () => <Sections />,
	nothingSetUp: () => (
		<Sections
			held={{ push: false, email: false, quietHours: false, address: null, feeds: 0, devices: [] }}
		/>
	),
	withoutEmailOnThePlan: () => <Sections held={{ email: false, emailAllowed: false }} />,
	saved: () => (
		<Sections
			notes={{
				channels: { message: STORY_INTL.t("notifications.channels.saved"), color: "success" },
				quiet: { message: STORY_INTL.t("notifications.quiet.saved"), color: "success" },
				devices: { message: STORY_INTL.t("notifications.devices.missing"), color: "warning" },
			}}
		/>
	),
} satisfies Stories;
