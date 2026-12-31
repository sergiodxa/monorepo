/**
 * Stories for what tells a service's status at a glance: the banner over a page, and the icon
 * and badge on each row, in every status.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { hstack, vstack } from "@sdxc/u/layout";

import { STORY_T } from "~/app/test/stories-public";
import {
	SERVICE_STATUSES,
	StatusBadge,
	StatusBanner,
	StatusIcon,
} from "~/resources/views/status-pages/status-indicators";
export default {
	Banners: () => (
		<div mix={vstack({ gap: 4, align: "stretch" })}>
			<StatusBanner status="operational">{STORY_T("statusPage.banner.operational")}</StatusBanner>
			<StatusBanner status="degraded">{STORY_T("statusPage.banner.degraded")}</StatusBanner>
			<StatusBanner status="down">{STORY_T("statusPage.banner.down")}</StatusBanner>
		</div>
	),
	"Icons and badges": () => (
		<div mix={vstack({ gap: 3, align: "start" })}>
			{SERVICE_STATUSES.map((status) => (
				<div key={status} mix={hstack({ gap: 3, align: "center" })}>
					<StatusIcon status={status} />
					<StatusBadge status={status}>{STORY_T(`statusPage.status.${status}`)}</StatusBadge>
				</div>
			))}
		</div>
	),
} satisfies Stories;
