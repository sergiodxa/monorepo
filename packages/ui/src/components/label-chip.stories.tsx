/**
 * Labels in the colors people gave them, as filled pills and as a dot beside the name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { flexWrap, hstack } from "@sdxc/u/layout";

import { LabelChip } from "./label-chip.js";

export default {
	pills: () => (
		<div mix={[hstack({ gap: 2, align: "center" }), flexWrap()]}>
			<LabelChip color="#d73a4a">bug</LabelChip>
			<LabelChip color="#a2eeef">enhancement</LabelChip>
			<LabelChip color="#fbca04">needs triage</LabelChip>
			<LabelChip color="#0e8a16">good first issue</LabelChip>
			<LabelChip color="#5319e7">design</LabelChip>
			<LabelChip color="#1d1d1f">wontfix</LabelChip>
			<LabelChip hue={245}>docs</LabelChip>
		</div>
	),
	dots: () => (
		<div mix={[hstack({ gap: 2, align: "center" }), flexWrap()]}>
			<LabelChip variant="dot" color="oklch(0.63 0.19 25)">
				Bug
			</LabelChip>
			<LabelChip variant="dot" color="oklch(0.62 0.13 150)">
				Feature
			</LabelChip>
			<LabelChip variant="dot" color="oklch(0.74 0.14 75)">
				Performance
			</LabelChip>
		</div>
	),
} satisfies Stories;
