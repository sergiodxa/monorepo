/**
 * The monthly governance system: governments the player does not control respond to the month
 * just closed by their rules, after the economy has settled it, so every rule reads a complete
 * month and its decision applies from the next one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { MONTH } from "../calendar";
import { governSimulated } from "../governance";

/** Writes only the rates and policies simulated governments set, and its own record. */
export const governance: System = {
	name: "governance",
	interval: MONTH,
	owns: ["governance", "governments.*.taxRates", "governments.*.policies"],
	phases: {
		respond({ world }) {
			governSimulated(world);
		},
	},
};
