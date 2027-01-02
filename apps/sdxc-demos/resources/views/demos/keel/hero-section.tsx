/**
 * The band Keel's page opens with. It shows the product beside the claim, so a reader sees the
 * dashboard, the meters and the API call before scrolling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { LinkButton } from "@sdxc/ui";
import {
	CodeStage,
	Crosshair,
	LandingHeader,
	LandingHero,
	ProductFrame,
	SegmentedStage,
} from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import { MetersPanel } from "~/resources/views/demos/keel/product-panels";
import { RevenueBoard } from "~/resources/views/demos/keel/revenue-board";
import { TRACK_USAGE_TS } from "~/resources/views/demos/keel/track-usage";

/**
 * The opening band: the claim set flush left over a stage that switches between the
 * dashboard, the meters and the API call, pinned at its corners like a drawing. The
 * release pin under the actions links the newest changelog entry.
 *
 * @returns The render function producing the hero.
 */
export function HeroSection() {
	return () => (
		<LandingHero tone="grid" entrance>
			<LandingHero.Header>
				<LandingHeader.Title>Turn API usage into paid invoices</LandingHeader.Title>
				<LandingHeader.Description>
					Keel meters every event your product emits, prices it on any plan you can describe and
					sends the invoice on the first of the month, so{" "}
					<strong>finance closes without asking engineering</strong>.
				</LandingHeader.Description>
				<LandingHeader.Actions>
					<LinkButton href="#start" color="brand" mix={[landingCtaChrome()]}>
						Start free
					</LinkButton>
					<LinkButton href="#product" variant="surface" mix={[landingCtaChrome()]}>
						Read the quickstart
					</LinkButton>
				</LandingHeader.Actions>
				<LandingHeader.Release>
					<a href="#changelog">v4.2 · Spend alerts, Oct 28</a>
				</LandingHeader.Release>
			</LandingHero.Header>
			<LandingHero.Media>
				<div mix={[raw({ position: "relative" })]}>
					<SegmentedStage name="keel-hero-views" aria-label="Keel product views" align="start">
						<SegmentedStage.Item value="revenue" defaultChecked>
							<SegmentedStage.Label>Revenue</SegmentedStage.Label>
							<SegmentedStage.Panel>
								<ProductFrame>
									<ProductFrame.Chrome>
										<ProductFrame.Lights />
										<ProductFrame.Title>Revenue</ProductFrame.Title>
										<ProductFrame.Url>app.keel.dev</ProductFrame.Url>
									</ProductFrame.Chrome>
									<ProductFrame.Body>
										<RevenueBoard />
									</ProductFrame.Body>
								</ProductFrame>
							</SegmentedStage.Panel>
						</SegmentedStage.Item>
						<SegmentedStage.Item value="meters">
							<SegmentedStage.Label>Meters</SegmentedStage.Label>
							<SegmentedStage.Panel>
								<MetersPanel />
							</SegmentedStage.Panel>
						</SegmentedStage.Item>
						<SegmentedStage.Item value="api">
							<SegmentedStage.Label>API</SegmentedStage.Label>
							<SegmentedStage.Panel>
								<CodeStage variant="slab" language="ts" lineNumbers>
									<CodeStage.Header>
										<CodeStage.Title>track-usage.ts</CodeStage.Title>
									</CodeStage.Header>
									<CodeStage.Body>{TRACK_USAGE_TS}</CodeStage.Body>
								</CodeStage>
							</SegmentedStage.Panel>
						</SegmentedStage.Item>
					</SegmentedStage>
					<Crosshair corner="end-start" size="md" />
					<Crosshair corner="end-end" size="md" />
				</div>
			</LandingHero.Media>
		</LandingHero>
	);
}
