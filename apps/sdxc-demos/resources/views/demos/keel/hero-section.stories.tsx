/**
 * Keel's opening band on each of its stages: the dashboard, the meters and the API call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { HeroSection } from "~/resources/views/demos/keel/hero-section";
import { KEEL_THEME } from "~/resources/views/demos/keel/theme";

export default {
	dashboard: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...KEEL_THEME}>
				<HeroSection />
			</DemoTheme>
		</StoryPage>
	),
	meters: () => (
		<StoryPage siteFooter={false} press='input[value="meters"]'>
			<DemoTheme {...KEEL_THEME}>
				<HeroSection />
			</DemoTheme>
		</StoryPage>
	),
	apiCall: () => (
		<StoryPage siteFooter={false} press='input[value="api"]'>
			<DemoTheme {...KEEL_THEME}>
				<HeroSection />
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
