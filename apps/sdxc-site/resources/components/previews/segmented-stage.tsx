/**
 * Live preview for `SegmentedStage` as hero media: a landing hero whose stage switches
 * between the status page, an incident and the API behind a centred pill control. It
 * switches with CSS alone and keeps one height, so the page below never jumps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Button, HeadingScope, LinkButton } from "@sdxc/ui";
import {
	CodeStage,
	LandingHeader,
	LandingHero,
	ProductFrame,
	SegmentedStage,
} from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import { IncidentCard, StatusBoard } from "~/resources/components/demo-media";

/** The request the API panel shows. */
const SNIPPET = `let response = await fetch("https://api.beacon.dev/v1/monitors", {
	method: "POST",
	headers: { authorization: \`Bearer \${token}\` },
	body: JSON.stringify({ url: "https://api.example.com/health", every: "30s" }),
});`;

/** The source the page shows, matching the markup below. */
const CODE = `<LandingHero>
	<LandingHero.Header>
		<LandingHeader.Title>Know it is down before your users do</LandingHeader.Title>
		<LandingHeader.Description>
			Checks from six regions, and a status page your customers trust.
		</LandingHeader.Description>
		<LandingHeader.Actions>…</LandingHeader.Actions>
	</LandingHero.Header>
	<LandingHero.Media>
		<SegmentedStage name="hero-views" aria-label="Product views">
			<SegmentedStage.Item value="status" defaultChecked>
				<SegmentedStage.Label>Status page</SegmentedStage.Label>
				<SegmentedStage.Panel>
					<ProductFrame>
						<ProductFrame.Chrome>
							<ProductFrame.Lights />
							<ProductFrame.Title>Status</ProductFrame.Title>
							<ProductFrame.Url>status.example.com</ProductFrame.Url>
						</ProductFrame.Chrome>
						<ProductFrame.Body>
							<StatusBoard />
						</ProductFrame.Body>
					</ProductFrame>
				</SegmentedStage.Panel>
			</SegmentedStage.Item>
			<SegmentedStage.Item value="incident">
				<SegmentedStage.Label>Incidents</SegmentedStage.Label>
				<SegmentedStage.Panel>
					<ProductFrame>
						<ProductFrame.Chrome>
							<ProductFrame.Lights />
							<ProductFrame.Title>Incident</ProductFrame.Title>
							<ProductFrame.Url>app.beacon.dev</ProductFrame.Url>
						</ProductFrame.Chrome>
						<ProductFrame.Body>
							<IncidentCard />
						</ProductFrame.Body>
					</ProductFrame>
				</SegmentedStage.Panel>
			</SegmentedStage.Item>
			<SegmentedStage.Item value="api">
				<SegmentedStage.Label>API</SegmentedStage.Label>
				<SegmentedStage.Panel>
					<CodeStage variant="slab" language="ts">
						<CodeStage.Header>
							<CodeStage.Title>create-monitor.ts</CodeStage.Title>
						</CodeStage.Header>
						<CodeStage.Body>{snippet}</CodeStage.Body>
					</CodeStage>
				</SegmentedStage.Panel>
			</SegmentedStage.Item>
		</SegmentedStage>
	</LandingHero.Media>
</LandingHero>`;

/** What the preview registry reads: the source to show, and the hero to draw. */
export default {
	code: CODE,
	viewports: true,
	render: () => (
		<HeadingScope>
			<LandingHero>
				<LandingHero.Header>
					<LandingHeader.Title>Know it is down before your users do</LandingHeader.Title>
					<LandingHeader.Description>
						Checks from six regions, alerts that only fire when <strong>two regions agree</strong>,
						and a status page your customers trust.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button color="brand" mix={[landingCtaChrome()]}>
							Start free
						</Button>
						<LinkButton href="/examples/pricing" variant="surface" mix={[landingCtaChrome()]}>
							See pricing
						</LinkButton>
					</LandingHeader.Actions>
				</LandingHero.Header>
				<LandingHero.Media>
					<SegmentedStage name="preview-hero-views" aria-label="Product views">
						<SegmentedStage.Item value="status" defaultChecked>
							<SegmentedStage.Label>Status page</SegmentedStage.Label>
							<SegmentedStage.Panel>
								<ProductFrame>
									<ProductFrame.Chrome>
										<ProductFrame.Lights />
										<ProductFrame.Title>Status</ProductFrame.Title>
										<ProductFrame.Url>status.example.com</ProductFrame.Url>
									</ProductFrame.Chrome>
									<ProductFrame.Body>
										<StatusBoard />
									</ProductFrame.Body>
								</ProductFrame>
							</SegmentedStage.Panel>
						</SegmentedStage.Item>
						<SegmentedStage.Item value="incident">
							<SegmentedStage.Label>Incidents</SegmentedStage.Label>
							<SegmentedStage.Panel>
								<ProductFrame>
									<ProductFrame.Chrome>
										<ProductFrame.Lights />
										<ProductFrame.Title>Incident</ProductFrame.Title>
										<ProductFrame.Url>app.beacon.dev</ProductFrame.Url>
									</ProductFrame.Chrome>
									<ProductFrame.Body>
										<IncidentCard />
									</ProductFrame.Body>
								</ProductFrame>
							</SegmentedStage.Panel>
						</SegmentedStage.Item>
						<SegmentedStage.Item value="api">
							<SegmentedStage.Label>API</SegmentedStage.Label>
							<SegmentedStage.Panel>
								<CodeStage variant="slab" language="ts">
									<CodeStage.Header>
										<CodeStage.Title>create-monitor.ts</CodeStage.Title>
									</CodeStage.Header>
									<CodeStage.Body>{SNIPPET}</CodeStage.Body>
								</CodeStage>
							</SegmentedStage.Panel>
						</SegmentedStage.Item>
					</SegmentedStage>
				</LandingHero.Media>
			</LandingHero>
		</HeadingScope>
	),
};
