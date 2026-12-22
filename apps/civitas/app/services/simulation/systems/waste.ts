/**
 * The city's waste collected once a day: each district's waste goes to its nearest depot's
 * trucks and on to a landfill or dump, the region takes what they leave while it is paid to,
 * and the rest waits for the next day.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { DAY } from "../calendar";
import { runWasteDay } from "../waste";

/** Collects after the day's census and before the month's accounts close, so the region bills it. */
export const waste: System = {
	name: "waste",
	interval: DAY,
	owns: ["waste"],
	phases: {
		settle({ world }) {
			runWasteDay(world);
		},
	},
};
