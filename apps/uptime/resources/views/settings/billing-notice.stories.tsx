/**
 * What the billing page shows in place of the hosted billing pages: to somebody who does not own
 * the team, and when no page opened.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import BillingNotice from "~/resources/views/settings/billing-notice";

export default {
	ownerOnly: () => <BillingNotice kind="permission" team={STORY_TEAM} intl={STORY_INTL} />,
	unavailable: () => <BillingNotice kind="error" team={STORY_TEAM} intl={STORY_INTL} />,
} satisfies Stories;
