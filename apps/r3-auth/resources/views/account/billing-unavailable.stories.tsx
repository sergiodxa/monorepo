/**
 * Billing when its page could not be opened: because the payment platform did not answer, and
 * because the person has to confirm their address first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT } from "~/app/test/stories";
import BillingUnavailableView from "~/resources/views/account/billing-unavailable";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

export default {
	unavailable: () => (
		<BillingUnavailableView
			title={t("billing.unavailable.title")}
			description={t("billing.unavailable.description")}
			action={{ label: t("billing.unavailable.action"), href: "/account/billing" }}
		/>
	),
	unverified: () => (
		<BillingUnavailableView
			title={t("billing.unverified.title")}
			description={t("billing.unverified.description")}
			action={{ label: t("billing.unverified.action"), href: "/account/profile" }}
		/>
	),
} satisfies Stories;
