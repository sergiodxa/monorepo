/**
 * Mirrors subjects into billing customers so billing elsewhere can resolve a person by the id
 * this server issues, and opens the platform's own page for what a person pays.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Billing, Customer as BillingCustomer, CustomerRef } from "@sdxc/billing";
import type { Result } from "@sdxc/result";

import { ANY, BillingError } from "@sdxc/billing";
import { failure, isFailure, success } from "@sdxc/result";

import type { SelectSubject } from "~/database/schema";

/** The subject fields a billing customer is built from. */
export type BillableSubject = Pick<SelectSubject, "id" | "email_address" | "display_name">;

export default class Customer {
	/**
	 * Creates the customer for a subject, linked to the id this server issues in the
	 * same call, since the external id is part of the creation input.
	 */
	static async create(
		billing: Billing,
		subject: BillableSubject,
	): Promise<Result<BillingCustomer, BillingError>> {
		return await billing.customers.create({
			email: subject.email_address,
			externalId: subject.id,
			name: subject.display_name,
		});
	}

	/**
	 * Resolves the billing customer for a subject at sign-up: reuses the customer already
	 * registered under the subject's address, and otherwise creates one.
	 */
	static async findOrCreateByEmail(
		billing: Billing,
		subject: BillableSubject,
	): Promise<Result<BillingCustomer, BillingError>> {
		let found = await billing.customers.findByEmail(subject.email_address);
		if (!isFailure(found)) return found;
		if (found.error.code !== "not_found") return found;

		return await Customer.create(billing, subject);
	}

	/**
	 * Moves a subject's customer to their current address: the one linked to them, or one known
	 * only by the address they had. Someone who never became a customer has nothing to move.
	 *
	 * @param previousAddress - The address their customer may still be filed under.
	 */
	static async changeEmail(
		billing: Billing,
		subject: BillableSubject,
		previousAddress: string,
	): Promise<Result<BillingCustomer | null, BillingError>> {
		let customer = await billing.customers.find({ externalId: subject.id });
		if (isFailure(customer) && customer.error.code === "not_found") {
			customer = await billing.customers.findByEmail(previousAddress);
		}
		if (isFailure(customer)) {
			return customer.error.code === "not_found" ? success(null) : customer;
		}
		return await billing.customers.update(
			{ id: customer.data.id },
			{ email: subject.email_address },
		);
	}

	/**
	 * Whether a subject pays for something that will renew, whichever app sold it, and whether
	 * they ever bought anything. A plan already set to end counts as none. Both questions go out
	 * at once, since a page waits for the answer.
	 */
	static async findPlan(
		billing: Billing,
		subject: BillableSubject & Pick<SelectSubject, "email_verified_at">,
	): Promise<Result<{ customer: boolean; renews: boolean }, BillingError>> {
		let [linked, renews] = await Promise.all([
			billing.customers.find({ externalId: subject.id }),
			Customer.#hasRenewingPlan(billing, { externalId: subject.id }),
		]);
		if (!isFailure(linked)) {
			return isFailure(renews) ? renews : success({ customer: true, renews: renews.data });
		}
		if (linked.error.code !== "not_found") return linked;
		if (subject.email_verified_at === null) return success({ customer: false, renews: false });

		let customer = await billing.customers.findByEmail(subject.email_address);
		if (isFailure(customer)) {
			if (customer.error.code !== "not_found") return customer;
			return success({ customer: false, renews: false });
		}

		let found = await Customer.#hasRenewingPlan(billing, { id: customer.data.id });
		return isFailure(found) ? found : success({ customer: true, renews: found.data });
	}

	/** Whether a customer has a plan that will charge them again. */
	static async #hasRenewingPlan(
		billing: Billing,
		customer: CustomerRef,
	): Promise<Result<boolean, BillingError>> {
		let found = await billing.subscriptions.list({
			customer,
			status: ["trialing", "active", "past_due"],
			product: ANY,
			limit: 100,
		});
		if (isFailure(found)) return found;
		return success(found.data.items.some((subscription) => !subscription.cancelAtPeriodEnd));
	}

	/**
	 * Opens the page where a subject manages what they pay for, whichever app sold it, and creates
	 * their customer when sign-up could not. A customer known only by its address opens for nobody
	 * but someone who proved that address, since the page lists its invoices.
	 *
	 * @param returnTo - Where the platform's page sends the subject back to.
	 * @returns The page's address, or `not_found` for an unproved address with no customer linked.
	 */
	static async openPortal(
		billing: Billing,
		subject: BillableSubject & Pick<SelectSubject, "email_verified_at">,
		returnTo: string,
	): Promise<Result<string, BillingError>> {
		let { portal } = billing;
		if (!portal) {
			return failure(
				new BillingError("This platform hosts no billing page", {
					code: "unsupported",
					connection: billing.connection,
				}),
			);
		}

		let customer = await billing.customers.find({ externalId: subject.id });
		if (
			isFailure(customer) &&
			customer.error.code === "not_found" &&
			subject.email_verified_at !== null
		) {
			customer = await Customer.findOrCreateByEmail(billing, subject);
		}
		if (isFailure(customer)) return customer;

		let opened = await portal.create({ customer: { id: customer.data.id }, returnTo });
		return isFailure(opened) ? opened : success(opened.data.url);
	}
}
