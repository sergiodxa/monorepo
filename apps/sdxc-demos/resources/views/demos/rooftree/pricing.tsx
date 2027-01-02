/**
 * Rooftree's two plans, free and Plus, the band every pricing link on the page scrolls to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LinkButton } from "@sdxc/ui";
import { CheckList, CheckRow, LandingHeader, PricingBand } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import { renderNearView } from "~/resources/views/demos/near-view";

/**
 * The pricing band: a free plan that covers a small household for good, and Plus,
 * priced per household rather than per person.
 *
 * @returns The render function producing the band.
 */
export function Pricing() {
	return () => (
		<PricingBand id="pricing" mix={[renderNearView(730, 1160)]} tone="tinted" columns={2}>
			<LandingHeader>
				<LandingHeader.Eyebrow>Pricing</LandingHeader.Eyebrow>
				<LandingHeader.Title>Free for most homes</LandingHeader.Title>
				<LandingHeader.Description>
					Start free and stay there if it fits. <strong>Plus is priced per household</strong>,
					however many people live in it.
				</LandingHeader.Description>
			</LandingHeader>
			<PricingBand.Plans>
				<PricingBand.Plan>
					<PricingBand.PlanHeader>
						<PricingBand.Name>Free</PricingBand.Name>
					</PricingBand.PlanHeader>
					<PricingBand.Price>
						$0<PricingBand.Period>forever</PricingBand.Period>
					</PricingBand.Price>
					<PricingBand.Description>
						Everything a couple or a small flat needs to share.
					</PricingBand.Description>
					<CheckList>
						<CheckRow>Up to 4 people</CheckRow>
						<CheckRow>Unlimited lists and chores</CheckRow>
						<CheckRow>Shared calendar</CheckRow>
						<CheckRow>Works offline on every device</CheckRow>
					</CheckList>
					<PricingBand.Action>
						<LinkButton href="#download" variant="surface" mix={[landingCtaChrome()]}>
							Download free
						</LinkButton>
					</PricingBand.Action>
				</PricingBand.Plan>
				<PricingBand.Plan featured>
					<PricingBand.PlanHeader>
						<PricingBand.Name>Plus</PricingBand.Name>
						<span>Most households</span>
					</PricingBand.PlanHeader>
					<PricingBand.Price>
						$4<PricingBand.Period>/month, billed yearly</PricingBand.Period>
					</PricingBand.Price>
					<PricingBand.Description>
						For bigger families and homes that plan the whole week.
					</PricingBand.Description>
					<CheckList>
						<CheckRow>Unlimited people and kid accounts</CheckRow>
						<CheckRow>Meal plans that fill the list</CheckRow>
						<CheckRow>Reminders by place</CheckRow>
						<CheckRow>Two years of history and receipts</CheckRow>
						<CheckRow>Priority help from a person</CheckRow>
					</CheckList>
					<PricingBand.Action>
						<LinkButton href="#download" color="brand" mix={[landingCtaChrome()]}>
							Try Plus free for 30 days
						</LinkButton>
					</PricingBand.Action>
				</PricingBand.Plan>
			</PricingBand.Plans>
		</PricingBand>
	);
}
