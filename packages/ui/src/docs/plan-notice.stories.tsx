/**
 * The line that says which plans have what a page covers, with a link to them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { PlanNotice } from "./plan-notice.js";

export default {
	plansAndRole: () => (
		<PlanNotice>
			Available on the <a href="/pricing">Team and Business plans</a>, for workspace admins.
		</PlanNotice>
	),
} satisfies Stories;
