/**
 * The models over the shared D1 catalog, bound once per isolate beside the catalog's
 * connection. Entries are eager because the module holding the binding reaches for all
 * of them across the follow path, a feed's life and billing deliveries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BoundRegistry } from "@sdxc/data-model";

import { createModels } from "@sdxc/data-model";

import { AccountDeletions } from "~/app/models/catalog/account-deletions";
import { BillingCustomers } from "~/app/models/catalog/billing-customers";
import { BillingDeliveries } from "~/app/models/catalog/billing-deliveries";
import { BillingSubscriptions } from "~/app/models/catalog/billing-subscriptions";
import { CatalogFeeds } from "~/app/models/catalog/feeds";
import { SupportVisits } from "~/app/models/catalog/support-visits";

/** Every model over the catalog database. */
export const catalogModels = createModels({
	feeds: CatalogFeeds,
	billingCustomers: BillingCustomers,
	billingSubscriptions: BillingSubscriptions,
	billingDeliveries: BillingDeliveries,
	supportVisits: SupportVisits,
	accountDeletions: AccountDeletions,
});

/** The registry bound to the catalog's connection. */
export type CatalogModels = BoundRegistry<typeof catalogModels>;
