/**
 * The three feature bands from the landing-page guide: a split band beside an incident
 * screen, a tinted grid of three features, and a numbered steps band. A staged screen
 * stands in for the screenshot the guide's snippet loads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { BellRingIcon, GaugeIcon, GlobeIcon } from "@sdxc/icons";
import { Feature, FeatureBand, LandingHeader, ProductFrame, StepList } from "@sdxc/ui/landing";

import { IncidentCard } from "~/resources/components/demo-media";

/** What the guide demo registry reads: the three bands, drawn at a page's width. */
export default {
	viewports: true,
	render: () => (
		<>
			<FeatureBand layout="split">
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>Incidents</LandingHeader.Eyebrow>
						<LandingHeader.Title>Incidents write their own record</LandingHeader.Title>
						<LandingHeader.Description>
							Every state change lands on the timeline as it happens, so the{" "}
							<strong>post-mortem is already written</strong> when the page clears.
						</LandingHeader.Description>
					</LandingHeader>
					<ul>
						<li>Status changes posted as they happen</li>
						<li>Responders and acknowledgements recorded</li>
						<li>One link to share with customers</li>
					</ul>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<ProductFrame shadow="stage">
						<ProductFrame.Chrome>
							<ProductFrame.Lights />
							<ProductFrame.Title>Incident #482</ProductFrame.Title>
						</ProductFrame.Chrome>
						<ProductFrame.Body>
							<IncidentCard />
						</ProductFrame.Body>
					</ProductFrame>
				</FeatureBand.Media>
			</FeatureBand>

			<FeatureBand layout="grid" tone="brand" inset columns={3}>
				<LandingHeader>
					<LandingHeader.Eyebrow>On-call</LandingHeader.Eyebrow>
					<LandingHeader.Title>Built for the 3 a.m. page</LandingHeader.Title>
				</LandingHeader>
				<FeatureBand.Body>
					<Feature>
						<Feature.Icon>
							<GlobeIcon />
						</Feature.Icon>
						<Feature.Title>Six probe regions</Feature.Title>
						<Feature.Description>
							Every check runs from <strong>three continents</strong>, so a local outage never hides
							behind a healthy one.
						</Feature.Description>
					</Feature>
					<Feature>
						<Feature.Icon>
							<BellRingIcon />
						</Feature.Icon>
						<Feature.Title>Alerts that agree</Feature.Title>
						<Feature.Description>
							A page fires only when <strong>two regions</strong> see the failure, which keeps flaky
							networks off your phone.
						</Feature.Description>
					</Feature>
					<Feature>
						<Feature.Icon>
							<GaugeIcon />
						</Feature.Icon>
						<Feature.Title>Latency per region</Feature.Title>
						<Feature.Description>
							Response time is charted per region, so you see <strong>slow before down</strong>.
						</Feature.Description>
					</Feature>
				</FeatureBand.Body>
			</FeatureBand>

			<FeatureBand layout="steps">
				<LandingHeader>
					<LandingHeader.Eyebrow>Setup</LandingHeader.Eyebrow>
					<LandingHeader.Title>Live in three steps</LandingHeader.Title>
				</LandingHeader>
				<FeatureBand.Body>
					<StepList.Item>
						<StepList.Title>Add a monitor</StepList.Title>
						<StepList.Body>
							Paste the URL you want watched and pick the regions that check it.
						</StepList.Body>
					</StepList.Item>
					<StepList.Item>
						<StepList.Title>Pick who gets paged</StepList.Title>
						<StepList.Body>Route alerts to a rotation, a channel, or a single phone.</StepList.Body>
					</StepList.Item>
					<StepList.Item>
						<StepList.Title>Share the status page</StepList.Title>
						<StepList.Body>
							Customers subscribe and hear about incidents before they ask.
						</StepList.Body>
					</StepList.Item>
				</FeatureBand.Body>
			</FeatureBand>
		</>
	),
};
