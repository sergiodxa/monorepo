/**
 * The monthly public-finance system: records each government's revenue for pricing loans and
 * services every loan. It runs in the settle phase before the economy closes the month, so
 * interest and principal appear in the same month's ledger as the taxes that paid them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { MONTH } from "../calendar";
import { recordRevenue, serviceLoan } from "../debt";

/** Services loans in the order they were taken, so a short treasury pays its oldest debt first. */
export const publicFinance: System = {
	name: "public-finance",
	interval: MONTH,
	owns: ["debt"],
	phases: {
		settle({ world }) {
			recordRevenue(world);
			for (let loan of Object.values(world.data.debt.loans)) serviceLoan(world, loan);
		},
	},
	invariants: [
		{
			name: "loans-owed",
			watch: () => (world) =>
				Object.values(world.data.debt.loans).flatMap((loan) => {
					let amounts = [loan.outstanding, loan.arrears, loan.instalment];
					if (amounts.every(Number.isSafeInteger) && loan.arrears <= loan.outstanding) return [];
					return [`${loan.id} owes ${loan.outstanding} with ${loan.arrears} past due`];
				}),
		},
	],
};
