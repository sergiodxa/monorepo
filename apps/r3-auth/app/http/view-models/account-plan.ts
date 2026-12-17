/**
 * Words a plan for the person who pays for it: its name, its price and when it renews or ends,
 * so they know what they cancel.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Subscription } from "@sdxc/billing";

import { minorUnitDigits } from "@sdxc/billing";
import * as s from "remix/data-schema";

import type { AppContext } from "~/app/initializers/router";

import { formatDay } from "~/app/http/view-models/two-step";

/** A plan as a row shows it. */
export interface PlanRow {
	id: string;
	name: string;
	/** Its price and what happens next. */
	detail: string;
	/** Whether it can still be cancelled. */
	renews: boolean;
	/** What cancelling means for this one. */
	confirm: { title: string; description: string };
}

/** The part of the payment provider's answer that names what was bought. */
const ProductSchema = s.object({ product: s.object({ name: s.string() }) });

/**
 * The plan's name at the payment provider, since each app sells its own and this server lists
 * none of them.
 */
function planName(ctx: AppContext, plan: Subscription): string {
	let known = s.parseSafe(ProductSchema, plan.providerData);
	return known.success ? known.value.product.name : ctx.intl.t("deleteAccount.plans.unnamed");
}

/** The price with how often it is paid, or `null` for a plan with no fixed one. */
function planPrice(ctx: AppContext, { amount, interval }: Subscription): string | null {
	if (!amount || !interval) return null;
	let value = amount.amount / 10 ** minorUnitDigits(amount.currency);
	let price = new Intl.NumberFormat(ctx.locale, {
		style: "currency",
		currency: amount.currency.toUpperCase(),
		minimumFractionDigits: Number.isInteger(value) ? 0 : undefined,
	}).format(value);
	return ctx.intl.t(`deleteAccount.plans.price.${interval}`, { price });
}

/** When the paid time of a plan is over, in words. */
function planEnd(ctx: AppContext, plan: Subscription): string | null {
	let end = plan.endsAt ?? plan.currentPeriodEnd;
	return end && formatDay(end.getTime(), ctx.locale);
}

/** Shapes a plan for its row. */
export function toPlanRow(ctx: AppContext, plan: Subscription): PlanRow {
	let t = ctx.intl.t;
	let name = planName(ctx, plan);
	let renews = !plan.cancelAtPeriodEnd;
	let date = planEnd(ctx, plan);
	let next =
		date && t(renews ? "deleteAccount.plans.renews" : "deleteAccount.plans.ends", { date });

	return {
		id: plan.id,
		name,
		detail: [planPrice(ctx, plan), next].filter((part) => part !== null).join(" · "),
		renews,
		confirm: {
			title: t("deleteAccount.plans.confirm.title", { name }),
			description: date
				? t("deleteAccount.plans.confirm.until", { date })
				: t("deleteAccount.plans.confirm.description"),
		},
	};
}
