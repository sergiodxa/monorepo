/**
 * Keel's three plans, the middle one featured.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { PricingSection } from "~/resources/views/demos/keel/pricing-section";
import { KEEL_THEME } from "~/resources/views/demos/keel/theme";

export default {
	usual: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...KEEL_THEME}>
				<PricingSection />
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
