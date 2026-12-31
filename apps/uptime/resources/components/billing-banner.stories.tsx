/**
 * The strip a team sees while its checks are paused, by what paused them and who is reading.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import BillingBanner from "~/resources/components/billing-banner";

const PAGE = { intl: STORY_INTL, teamSlug: STORY_TEAM.slug };

export default {
	pastDueOwner: () => <BillingBanner {...PAGE} problem="past_due" isOwner />,
	pastDueMember: () => <BillingBanner {...PAGE} problem="past_due" isOwner={false} />,
	unsubscribedOwner: () => <BillingBanner {...PAGE} problem="unsubscribed" isOwner />,
	unsubscribedMember: () => <BillingBanner {...PAGE} problem="unsubscribed" isOwner={false} />,
} satisfies Stories;
