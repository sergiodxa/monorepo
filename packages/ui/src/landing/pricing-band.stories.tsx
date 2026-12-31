/**
 * A page's pricing band: three plans with the middle one featured, and two plans on a tinted
 * band.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { Badge } from "../components/badge.js";
import { HeadingScope } from "../components/heading-scope.js";
import { LinkButton } from "../components/link-button.js";
import { StoryPage } from "../test/story-page.js";

import { CheckList, CheckRow } from "./check-row.js";
import { LandingHeader } from "./landing-header.js";
import { PricingBand } from "./pricing-band.js";

/** The plans on sale: what each costs, who it is for and what it includes. */
const PLANS = [
	{
		name: "Hobby",
		price: "$0",
		description: "For side projects and a personal status page.",
		features: ["Five monitors", "Five-minute checks", "Email alerts", "One public status page"],
		action: "Start for free",
		featured: false,
	},
	{
		name: "Team",
		price: "$29",
		description: "For a product team that shares the on-call rotation.",
		features: [
			"Fifty monitors",
			"Thirty-second checks",
			"Slack, SMS and webhook alerts",
			"Status pages on your own domain",
			"Ninety days of response history",
		],
		action: "Start a 14-day trial",
		featured: true,
	},
	{
		name: "Business",
		price: "$99",
		description: "For companies with an uptime promise in their contracts.",
		features: [
			"Two hundred monitors",
			"Ten-second checks",
			"Escalation policies and schedules",
			"SLA reports every month",
			"SAML single sign-on",
		],
		action: "Talk to sales",
		featured: false,
	},
];

/** One plan's card. */
function Plan(handle: Handle<{ plan: (typeof PLANS)[number] }>) {
	return () => {
		let { plan } = handle.props;

		return (
			<PricingBand.Plan featured={plan.featured}>
				<PricingBand.PlanHeader>
					<PricingBand.Name>{plan.name}</PricingBand.Name>
					{plan.featured ? <Badge color="brand">Most popular</Badge> : null}
				</PricingBand.PlanHeader>
				<PricingBand.Price>
					{plan.price}
					<PricingBand.Period>/month</PricingBand.Period>
				</PricingBand.Price>
				<PricingBand.Description>{plan.description}</PricingBand.Description>
				<CheckList>
					{plan.features.map((feature) => (
						<CheckRow key={feature}>{feature}</CheckRow>
					))}
				</CheckList>
				<PricingBand.Action>
					<LinkButton
						href="/signup"
						color={plan.featured ? "brand" : "neutral"}
						variant={plan.featured ? "solid" : "surface"}
					>
						{plan.action}
					</LinkButton>
				</PricingBand.Action>
			</PricingBand.Plan>
		);
	};
}

export default {
	threePlans: () => (
		<StoryPage>
			<HeadingScope>
				<PricingBand>
					<LandingHeader>
						<LandingHeader.Eyebrow>Pricing</LandingHeader.Eyebrow>
						<LandingHeader.Title>Plans that grow with your pager</LandingHeader.Title>
						<LandingHeader.Description>
							Every plan checks from six regions. Pay for{" "}
							<strong>more monitors and faster checks</strong>, never for seats.
						</LandingHeader.Description>
					</LandingHeader>
					<PricingBand.Plans>
						{PLANS.map((plan) => (
							<Plan key={plan.name} plan={plan} />
						))}
					</PricingBand.Plans>
				</PricingBand>
			</HeadingScope>
		</StoryPage>
	),
	twoPlans: () => (
		<StoryPage>
			<HeadingScope>
				<PricingBand columns={2} tone="tinted">
					<LandingHeader layout="center">
						<LandingHeader.Title>Start free, pay when it matters</LandingHeader.Title>
					</LandingHeader>
					<PricingBand.Plans>
						{PLANS.slice(0, 2).map((plan) => (
							<Plan key={plan.name} plan={plan} />
						))}
					</PricingBand.Plans>
				</PricingBand>
			</HeadingScope>
		</StoryPage>
	),
} satisfies Stories;
