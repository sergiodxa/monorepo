/**
 * The SaaS demo landing: Keel, an invented usage-based billing product, set in a precise,
 * technical register: slate neutrals, one sea-green accent, hairline rails down the page,
 * numbered mono chapters, and product screens and code in every media slot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { when } from "@sdxc/u/state";

import type { DemoLanding } from "~/resources/views/demos";

import DemoMiniature from "~/resources/components/demo-miniature";
import DemoTheme from "~/resources/components/demo-theme";
import { ChangelogSection } from "~/resources/views/demos/keel/changelog-section";
import { ClosingBand } from "~/resources/views/demos/keel/closing-band";
import { CustomersStrip } from "~/resources/views/demos/keel/customers-strip";
import { FaqSection } from "~/resources/views/demos/keel/faq-section";
import { FiguresStrip } from "~/resources/views/demos/keel/figures-strip";
import { SaasFooter } from "~/resources/views/demos/keel/footer";
import { SaasHeader } from "~/resources/views/demos/keel/header";
import { HeroSection } from "~/resources/views/demos/keel/hero-section";
import { MeteringChapter } from "~/resources/views/demos/keel/metering-chapter";
import { PlatformChapter } from "~/resources/views/demos/keel/platform-chapter";
import { PricingSection } from "~/resources/views/demos/keel/pricing-section";
import { SecurityChapter } from "~/resources/views/demos/keel/security-chapter";
import { TestimonialSection } from "~/resources/views/demos/keel/testimonial-section";
import { KEEL_THEME } from "~/resources/views/demos/keel/theme";
import KeelThumbnail from "~/resources/views/demos/keel/thumbnail";
import { WorkflowBand } from "~/resources/views/demos/keel/workflow-band";

/**
 * The Keel page. The chapters between the hero and the workflow band, and between the
 * workflow band and the customers, stack as one ruled column; every in-page target clears
 * the sticky bar when a link scrolls to it.
 */
export default {
	title: "Keel — Usage-based billing for API companies",
	kind: "SaaS landing",
	tagline: "Usage-based billing for API companies.",
	artDirection: "Slate, sea green, hairlines and mono.",
	description:
		"Keel meters every event your product emits, prices it on any plan and sends the invoice on the first of the month.",
	thumbnail: () => (
		<DemoMiniature {...KEEL_THEME}>
			<KeelThumbnail />
		</DemoMiniature>
	),
	render: () => (
		<DemoTheme {...KEEL_THEME}>
			<SaasHeader />
			<main id="top" mix={[when("& [id]", raw({ scrollMarginBlockStart: "4.5rem" }))]}>
				<HeroSection />
				<CustomersStrip />
				<MeteringChapter />
				<FiguresStrip />
				<WorkflowBand />
				<PlatformChapter />
				<SecurityChapter />
				<ChangelogSection />
				<TestimonialSection />
				<PricingSection />
				<FaqSection />
				<ClosingBand />
			</main>
			<SaasFooter />
		</DemoTheme>
	),
} satisfies DemoLanding;
