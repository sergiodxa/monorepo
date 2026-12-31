/**
 * The quick check in the dashboard's header: before a check, with each answer an address can give,
 * and with why a check never ran.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { flex, gap, items } from "@sdxc/u/layout";

import type { QuickPingOutcome } from "~/app/http/controllers/actions/ping";

import { STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import StoryIntl from "~/app/test/story-intl";
import QuickPingBar from "~/resources/views/dashboard/quick-ping-bar";

/** The bar in a row like the header's, which sets its parts side by side. */
function Bar(handle: Handle<{ outcome?: QuickPingOutcome }>) {
	return () => (
		<StoryIntl>
			<div mix={[flex(), items("center"), gap("8px")]}>
				<QuickPingBar team={STORY_TEAM} intl={STORY_INTL} outcome={handle.props.outcome} />
			</div>
		</StoryIntl>
	);
}

/** An address that answered as it should. */
const UP: QuickPingOutcome = {
	kind: "result",
	id: "check_1",
	url: "https://acme.example.com/health",
	status: "up",
	responseStatus: 200,
	responseTimeMs: 184.2,
};

export default {
	usual: () => <Bar />,
	up: () => <Bar outcome={UP} />,
	degraded: () => (
		<Bar outcome={{ ...UP, status: "degraded", responseStatus: 302, responseTimeMs: 2310 }} />
	),
	noResponse: () => (
		<Bar outcome={{ ...UP, status: "down", responseStatus: null, responseTimeMs: null }} />
	),
	invalidUrl: () => <Bar outcome={{ kind: "error", id: "check_2", code: "invalidUrl" }} />,
	subscriptionRequired: () => (
		<Bar outcome={{ kind: "error", id: "check_3", code: "subscriptionRequired" }} />
	),
} satisfies Stories;
