/**
 * The supporting text beneath a control: one that answers the plan picked above it, and one that
 * explains an email field.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import { Description } from "./description.js";
import { Input } from "./input.js";
import { Label } from "./label.js";
import { Select } from "./select.js";

/** The plans in the order the picker lists them, with what each one gives the workspace. */
const PLANS = [
	{
		id: "starter",
		label: "Starter",
		note: "Up to 3 editors, 1 GB of storage, community support.",
	},
	{
		id: "team",
		label: "Team",
		note: "Unlimited editors, 100 GB of storage, and a 1-business-day response.",
	},
	{
		id: "enterprise",
		label: "Enterprise",
		note: "Everything in Team, plus SSO, audit logs, and a named contact.",
	},
];

/** A plan picker hydrated so the text beneath it describes the plan picked. */
export const PlanPicker = clientEntry(import.meta.url, function PlanPicker(handle: Handle) {
	let plan = "team";

	return () => (
		<div
			mix={[
				vstack({ gap: 2, align: "stretch" }),
				maxIs("22rem"),
				on<HTMLDivElement, "change">("change", (event) => {
					if (event.target instanceof HTMLSelectElement) plan = event.target.value;
					void handle.update();
				}),
			]}
		>
			<Label htmlFor="plan">Plan</Label>
			<Select id="plan" name="plan" aria-describedby="plan-note">
				{PLANS.map((option) => (
					<Select.Option key={option.id} value={option.id} selected={option.id === plan}>
						{option.label}
					</Select.Option>
				))}
			</Select>
			<Description id="plan-note">{PLANS.find((option) => option.id === plan)?.note}</Description>
		</div>
	);
});

export default {
	followsTheChoice: () => <PlanPicker />,
	underAField: () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), maxIs("22rem")]}>
			<Label htmlFor="billing-email">Billing email</Label>
			<Input
				id="billing-email"
				name="billingEmail"
				type="email"
				defaultValue="billing@acme.com"
				aria-describedby="billing-email-note"
			/>
			<Description id="billing-email-note">
				Invoices and renewal notices go here, not to the workspace owner.
			</Description>
		</div>
	),
} satisfies Stories;
