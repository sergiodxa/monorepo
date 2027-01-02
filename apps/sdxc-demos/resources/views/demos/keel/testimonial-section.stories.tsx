/**
 * The featured customer story over the short quotes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { TestimonialSection } from "~/resources/views/demos/keel/testimonial-section";
import { KEEL_THEME } from "~/resources/views/demos/keel/theme";

export default {
	usual: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...KEEL_THEME}>
				<TestimonialSection />
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
