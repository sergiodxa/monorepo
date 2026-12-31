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
	monitors: () => (
		<BandPage>
			<FeatureCapabilities slug="monitors" content={features.monitors!} t={STORY_T} />
		</BandPage>
	),
	alerts: () => (
		<BandPage>
			<FeatureCapabilities slug="alerts" content={features.alerts!} t={STORY_T} />
		</BandPage>
	),
	flows: () => (
		<BandPage>
			<FeatureCapabilities slug="flows" content={features.flows!} t={STORY_T} />
		</BandPage>
	),
	maintenance: () => (
		<BandPage>
			<FeatureCapabilities slug="maintenance" content={features.maintenance!} t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
