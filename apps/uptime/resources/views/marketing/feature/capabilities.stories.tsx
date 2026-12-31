/**
 * Stories for what a feature page says its feature does: as cards and as a plain list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import { features } from "~/resources/content/marketing";
import FeatureCapabilities from "~/resources/views/marketing/feature/capabilities";

export default {
	Monitors: () => (
		<BandPage>
			<FeatureCapabilities slug="monitors" content={features.monitors!} t={STORY_T} />
		</BandPage>
	),
	Alerts: () => (
		<BandPage>
			<FeatureCapabilities slug="alerts" content={features.alerts!} t={STORY_T} />
		</BandPage>
	),
	Flows: () => (
		<BandPage>
			<FeatureCapabilities slug="flows" content={features.flows!} t={STORY_T} />
		</BandPage>
	),
	Maintenance: () => (
		<BandPage>
			<FeatureCapabilities slug="maintenance" content={features.maintenance!} t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
