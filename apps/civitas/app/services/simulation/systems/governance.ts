/**
 * The monthly governance system: once the economy has settled the month just closed, it records
 * every bounded government's accounts and the pressures the opposition reads, then governments
 * the player does not control respond, so every rule reads a complete month.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { MONTH } from "../calendar";
import { recordPressures } from "../demands";
import { governSimulated, recordFiscalStates } from "../governance";

/** Writes only the rates and policies simulated governments set, and its own record. */
export const governance: System = {
	name: "governance",
	interval: MONTH,
	owns: ["governance", "governments.*.taxRates", "governments.*.policies"],
	phases: {
		respond({ world }) {
			recordFiscalStates(world);
			recordPressures(world);
			governSimulated(world);
		},
	},
};
