/**
 * A styling utility at work over the code that drew it, centered and filling the canvas.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { bg } from "@sdxc/u/color";
import { p } from "@sdxc/u/size";

import UtilityExample from "~/resources/components/utility-example";

export default {
	centered: () => (
		<UtilityExample code={'<div mix={[p(4), bg("brand.tint")]}>Padded</div>'}>
			<div mix={[p(4), bg("brand.tint")]}>Padded</div>
		</UtilityExample>
	),
	stretched: () => (
		<UtilityExample align="stretch" code={'<div mix={[p(4), bg("brand.tint")]}>Padded</div>'}>
			<div mix={[p(4), bg("brand.tint")]}>Padded</div>
		</UtilityExample>
	),
} satisfies Stories;
