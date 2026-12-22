/**
 * The monthly opinion system: once the economy has closed the month, residents judge each
 * government on what they lived with, so approval reads a complete month's figures.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { MONTH } from "../calendar";
import { updateOpinion } from "../opinion";

/** Writes only the opinion record. */
export const opinion: System = {
	name: "opinion",
	interval: MONTH,
	owns: ["opinion"],
	phases: {
		respond({ world }) {
			updateOpinion(world);
		},
	},
	invariants: [
		{
			name: "approval-within-bounds",
			watch: () => (world) =>
				Object.entries(world.data.opinion.governments)
					.filter(([, opinion]) => !(opinion.approval >= 0 && opinion.approval <= 1))
					.map(([government, opinion]) => `${government} has approval ${opinion.approval}`),
		},
	],
};
