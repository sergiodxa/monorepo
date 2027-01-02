/**
 * Keel's three plans and what each one includes, the band every pricing link on the page scrolls
 * to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Badge, LinkButton } from "@sdxc/ui";
import { CheckList, CheckRow, LandingHeader, PricingBand } from "@sdxc/ui/landing";

import { renderNearView } from "~/resources/views/demos/near-view";

/**
 * The pricing band: three plans with the middle one featured, priced on what a
 * customer bills rather than on seats.
 *
 * @returns The render function producing the band.
 */
export function PricingSection() {
	return () => (
		<PricingBand id="pricing" mix={[renderNearView(745, 1685)]}>
			<LandingHeader>
				<LandingHeader.Eyebrow>06 / Pricing</LandingHeader.Eyebrow>
				<LandingHeader.Title>Pay as your revenue grows</LandingHeader.Title>
				<LandingHeader.Description>
					Every plan meters without limits. You pay a share of <strong>what Keel bills</strong>,
					never for seats.
				</LandingHeader.Description>
			</LandingHeader>
			<PricingBand.Plans>
				<PricingBand.Plan>
					<PricingBand.PlanHeader>
						<PricingBand.Name>Starter</PricingBand.Name>
					</PricingBand.PlanHeader>
					<PricingBand.Price>
						$0<PricingBand.Period>/month</PricingBand.Period>
					</PricingBand.Price>
					<PricingBand.Description>
						For a first usage-priced product, until it bills $10k a month.
					</PricingBand.Description>
					<CheckList>
						<CheckRow>Unlimited events and meters</CheckRow>
						<CheckRow>Tiered and graduated pricing</CheckRow>
						<CheckRow>Invoices in 135 currencies</CheckRow>
						<CheckRow>Sandbox workspace</CheckRow>
					</CheckList>
					<PricingBand.Action>
						<LinkButton href="#start" variant="surface">
							Start free
						</LinkButton>
					</PricingBand.Action>
				</PricingBand.Plan>
				<PricingBand.Plan featured>
					<PricingBand.PlanHeader>
						<PricingBand.Name>Growth</PricingBand.Name>
						<Badge color="brand">Most popular</Badge>
					</PricingBand.PlanHeader>
					<PricingBand.Price>
						0.5%<PricingBand.Period>of billed revenue</PricingBand.Period>
					</PricingBand.Price>
					<PricingBand.Description>
						For a team selling usage plans to hundreds of customers.
					</PricingBand.Description>
					<CheckList>
						<CheckRow>Everything in Starter</CheckRow>
						<CheckRow>Customer portal on your domain</CheckRow>
						<CheckRow>Tax in 60 countries</CheckRow>
						<CheckRow>Payday-aware payment recovery</CheckRow>
						<CheckRow>SSO and audit log</CheckRow>
					</CheckList>
					<PricingBand.Action>
						<LinkButton href="#start" color="brand">
							Start a 30-day trial
						</LinkButton>
					</PricingBand.Action>
				</PricingBand.Plan>
				<PricingBand.Plan>
					<PricingBand.PlanHeader>
						<PricingBand.Name>Scale</PricingBand.Name>
					</PricingBand.PlanHeader>
					<PricingBand.Price>Custom</PricingBand.Price>
					<PricingBand.Description>
						For companies billing millions a month on committed contracts.
					</PricingBand.Description>
					<CheckList>
						<CheckRow>Everything in Growth</CheckRow>
						<CheckRow>Volume pricing on billed revenue</CheckRow>
						<CheckRow>Revenue recognition</CheckRow>
						<CheckRow>EU or US data residency</CheckRow>
						<CheckRow>A named billing engineer</CheckRow>
					</CheckList>
					<PricingBand.Action>
						<LinkButton href="#start" variant="surface">
							Talk to sales
						</LinkButton>
					</PricingBand.Action>
				</PricingBand.Plan>
			</PricingBand.Plans>
		</PricingBand>
	);
}
