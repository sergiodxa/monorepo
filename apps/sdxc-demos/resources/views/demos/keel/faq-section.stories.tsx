/**
 * The questions band, closed and with an answer open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { FaqSection } from "~/resources/views/demos/keel/faq-section";
import { KEEL_THEME } from "~/resources/views/demos/keel/theme";

export default {
	closed: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...KEEL_THEME}>
				<FaqSection />
			</DemoTheme>
		</StoryPage>
	),
	answerOpen: () => (
		<StoryPage siteFooter={false} press="summary">
			<DemoTheme {...KEEL_THEME}>
				<FaqSection />
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
