/**
 * The monthly governance system: once the economy has settled the month just closed, it records
 * every bounded government's accounts, then governments the player does not control respond by
 * their rules, so every rule reads a complete month and its decision applies from the next one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { MONTH } from "../calendar";
import { governSimulated, recordFiscalStates } from "../governance";

/** Writes only the rates and policies simulated governments set, and its own record. */
export const governance: System = {
	name: "governance",
	interval: MONTH,
	owns: ["governance", "governments.*.taxRates", "governments.*.policies"],
	phases: {
		respond({ world }) {
			recordFiscalStates(world);
			governSimulated(world);
		},
	},
};
