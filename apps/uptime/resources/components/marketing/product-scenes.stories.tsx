/**
 * Stories for the cropped moments of the product that landings show beside their copy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, PublicPart } from "~/app/test/stories-public";
import {
	AlertsScene,
	MonitorsScene,
	StatusPageScene,
} from "~/resources/components/marketing/product-scenes";

export default {
	Monitors: () => (
		<PublicPart>
			<MonitorsScene upLabel={STORY_T("statusPage.status.operational")} />
		</PublicPart>
	),
	Alerts: () => (
		<PublicPart>
			{" "}
			<AlertsScene
				down="api.example.com is DOWN"
				recovered="api.example.com is RECOVERED"
				downLabel={STORY_T("statusPage.status.down")}
				upLabel={STORY_T("statusPage.status.operational")}
			/>
		</PublicPart>
	),
	"Status page": () => (
		<PublicPart>
			<StatusPageScene banner={STORY_T("statusPage.banner.operational")} />
		</PublicPart>
	),
} satisfies Stories;
