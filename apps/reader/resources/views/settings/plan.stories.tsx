/**
 * Stories of the plan section: each plan, over its limits, with a card that failed and with a
 * payment page that did not open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { UserStore } from "~/app/models/user-store";

import { STORY_INTL, STORY_INTL_ES } from "~/app/test/stories";
import { STORY_NOW } from "~/app/test/story-clock";
import { storyEntitlement } from "~/app/test/story-settings";
import PlanSection from "~/resources/views/settings/plan";

/** Every limit passed at once, which is where a reader who moved down a plan stands. */
const OVER: UserStore.Limit[] = [
	{ limit: "feeds", tier: "free", current: 42, allowed: 20 },
	{ limit: "saved", tier: "free", current: 318, allowed: 100 },
];

export default {
	free: () => (
		<PlanSection
			intl={STORY_INTL}
			entitlement={storyEntitlement({ tier: "free", feeds: 3, saved: 1 })}
			billingFailed={false}
		/>
	),
	paid: () => (
		<PlanSection intl={STORY_INTL} entitlement={storyEntitlement()} billingFailed={false} />
	),
	premium: () => (
		<PlanSection
			intl={STORY_INTL}
			entitlement={storyEntitlement({ tier: "premium" })}
			billingFailed={false}
		/>
	),
	overItsLimits: () => (
		<PlanSection
			intl={STORY_INTL}
			entitlement={storyEntitlement({ tier: "free", over: OVER })}
			billingFailed={false}
		/>
	),
	cardFailed: () => (
		<PlanSection
			intl={STORY_INTL}
			entitlement={storyEntitlement({ graceUntil: STORY_NOW })}
			billingFailed={false}
		/>
	),
	billingPageFailed: () => (
		<PlanSection intl={STORY_INTL} entitlement={storyEntitlement()} billingFailed />
	),
	inSpanish: () => (
		<PlanSection
			intl={STORY_INTL_ES}
			entitlement={storyEntitlement({ tier: "free", over: OVER })}
			billingFailed
		/>
	),
} satisfies Stories;
