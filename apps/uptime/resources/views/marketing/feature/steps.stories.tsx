/**
 * Stories for how a feature is set up, one for each kind of picture its steps lead to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import { features } from "~/resources/content/marketing";
import FeatureSteps from "~/resources/views/marketing/feature/steps";

export default {
	"Alert emails": () => (
		<BandPage>
			<FeatureSteps slug="alerts" content={features.alerts!} t={STORY_T} />
		</BandPage>
	),
	Integrations: () => (
		<BandPage>
			<FeatureSteps slug="integrations" content={features.integrations!} t={STORY_T} />
		</BandPage>
	),
	Certificate: () => (
		<BandPage>
			<FeatureSteps slug="ssl" content={features.ssl!} t={STORY_T} />
		</BandPage>
	),
	"API keys screen": () => (
		<BandPage>
			<FeatureSteps slug="teams" content={features.teams!} t={STORY_T} />
		</BandPage>
	),
	"Code sample": () => (
		<BandPage>
			<FeatureSteps slug="api" content={features.api!} t={STORY_T} />
		</BandPage>
	),
	"Zone file": () => (
		<BandPage>
			<FeatureSteps slug="dns" content={features.dns!} t={STORY_T} />
		</BandPage>
	),
	"Theme files": () => (
		<BandPage>
			<FeatureSteps slug="status-pages" content={features["status-pages"]!} t={STORY_T} />
		</BandPage>
	),
	Flow: () => (
		<BandPage>
			<FeatureSteps slug="flows" content={features.flows!} t={STORY_T} />
		</BandPage>
	),
	Dashboard: () => (
		<BandPage>
			<FeatureSteps slug="monitors" content={features.monitors!} t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
