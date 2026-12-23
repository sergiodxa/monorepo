/**
 * The monthly public-finance system: records each government's revenue for pricing loans, pays
 * every revenue-sharing rule's shares and services every loan. It settles before the economy
 * closes the month, so its flows share a month's ledger with the taxes that fund them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { settleAgreements } from "../agreements";
import { MONTH } from "../calendar";
import { recordRevenue, serviceLoan } from "../debt";
import { reviewFirmRequests } from "../firm-requests";
import { settleSharing } from "../sharing";

/**
 * Shares are paid before loans are serviced, so a treasury meets its instalments from the month's
 * shares; loans are serviced oldest first, so a short treasury pays its oldest debt first.
 */
export const publicFinance: System = {
	name: "public-finance",
	interval: MONTH,
	owns: ["debt", "agreements"],
	phases: {
		settle({ world }) {
			world.report("openings", []);
			recordRevenue(world);
			for (let rule of world.data.revenueSharing) settleSharing(world, rule);
			settleAgreements(world);
			reviewFirmRequests(world);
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
