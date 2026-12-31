/**
 * The words inside a pill, set in the middle of its height.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { border } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { inlineFlex, items } from "@sdxc/u/layout";
import { bs, pi } from "@sdxc/u/size";

import { PillLabel } from "~/resources/components/pill-label";

export default {
	label: () => (
		<span
			mix={[
				inlineFlex(),
				items("center"),
				bs(8),
				pi(3),
				rounded("full"),
				border({ width: 1, color: "neutral" }),
			]}
		>
			<PillLabel>Tutorials</PillLabel>
		</span>
	),
} satisfies Stories;
